import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  base64ToBytes,
  bytesToBase64,
  decryptPayload,
  deriveAesKey,
  encryptPayload,
  randomBytes,
  sha256Hex,
} from '../lib/crypto';
import {
  deleteEncryptedItem,
  getVaultMeta,
  listEncryptedItems,
  putEncryptedItem,
  saveVaultMeta,
  wipeVaultDb,
} from '../lib/vaultDb';

const VERIFIER_TEXT = 'vault-integrity-check';

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read media'));
    reader.readAsDataURL(blob);
  });
}

export default function EvidenceVault() {
  const { t } = useTranslation();

  const [passphrase, setPassphrase] = useState('');
  const [vaultKey, setVaultKey] = useState(null);
  const [items, setItems] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [hasExistingVault, setHasExistingVault] = useState(false);

  // New entry state
  const [noteDate, setNoteDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Consent & erase modals
  const [shareTarget, setShareTarget] = useState(null);
  const [shareRecipient, setShareRecipient] = useState('Addis One-Stop Support Centre (Synthetic)');
  const [showEraseConfirm, setShowEraseConfirm] = useState(false);

  useEffect(() => {
    getVaultMeta()
      .then((meta) => setHasExistingVault(Boolean(meta)))
      .catch(() => setHasExistingVault(false));
  }, []);

  const handleOpenVault = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (passphrase.trim().length < 4) {
      setErrorMsg('Please enter a passphrase of at least 4 characters.');
      return;
    }

    try {
      let meta = await getVaultMeta();
      let key;

      if (!meta) {
        const salt = randomBytes(16);
        key = await deriveAesKey(passphrase, salt);
        const verifier = await encryptPayload(key, { check: VERIFIER_TEXT });
        meta = {
          salt: bytesToBase64(salt),
          verifierIv: verifier.iv,
          verifierCiphertext: verifier.ciphertext,
        };
        await saveVaultMeta(meta);
        setHasExistingVault(true);
      } else {
        const salt = base64ToBytes(meta.salt);
        key = await deriveAesKey(passphrase, salt);
        const verified = await decryptPayload(key, meta.verifierIv, meta.verifierCiphertext);
        if (verified?.check !== VERIFIER_TEXT) {
          throw new Error('Passphrase mismatch');
        }
      }

      const encryptedList = await listEncryptedItems();
      const decrypted = [];
      for (const rec of encryptedList) {
        const data = await decryptPayload(key, rec.iv, rec.ciphertext);
        decrypted.push({
          id: rec.id,
          createdAt: rec.createdAt,
          sha256: rec.sha256,
          ...data,
        });
      }

      setVaultKey(key);
      setItems(decrypted);
      setPassphrase('');
    } catch {
      setErrorMsg('Unable to unlock with that passphrase. Please try again.');
    }
  };

  const handleLockVault = () => {
    setVaultKey(null);
    setItems([]);
    setPassphrase('');
    setShareTarget(null);
    setStatusMsg('');
    setErrorMsg('');
  };

  const saveEncryptedEntry = async (entryPayload, hashSource) => {
    if (!vaultKey) return;
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const createdAt = new Date().toISOString();
      const sha256 = await sha256Hex(
        typeof hashSource === 'string' ? `${createdAt}|${hashSource}` : hashSource
      );
      const id =
        typeof window.crypto.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : `ev-${Date.now()}`;

      const payload = {
        ...entryPayload,
        entryDate: noteDate,
        createdAt,
      };
      const encrypted = await encryptPayload(vaultKey, payload);
      await putEncryptedItem({
        id,
        createdAt,
        sha256,
        iv: encrypted.iv,
        ciphertext: encrypted.ciphertext,
      });

      setItems((prev) => [{ id, sha256, ...payload }, ...prev]);
      setStatusMsg('Encrypted and saved on this device only.');
    } catch {
      setErrorMsg('Could not encrypt and save this item.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    await saveEncryptedEntry({ kind: 'note', text: trimmed }, trimmed);
    setNoteText('');
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('Please choose an image under 3 MB for low-bandwidth storage.');
      return;
    }
    const buf = await file.arrayBuffer();
    const dataUrl = await readBlobAsDataUrl(file);
    await saveEncryptedEntry(
      {
        kind: 'photo',
        fileName: file.name,
        mimeType: file.type,
        dataUrl,
      },
      buf
    );
  };

  const handleToggleVoiceRecord = async () => {
    setErrorMsg('');
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Voice recording is not available in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const buf = await blob.arrayBuffer();
        const dataUrl = await readBlobAsDataUrl(blob);
        await saveEncryptedEntry(
          {
            kind: 'voice',
            mimeType: blob.type,
            dataUrl,
          },
          buf
        );
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg('Microphone permission was not granted.');
    }
  };

  const handleDeleteItem = async (id) => {
    await deleteEncryptedItem(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleConfirmShare = () => {
    if (!shareTarget) return;
    const exportPacket = {
      notice: 'Explicit survivor-consented export (synthetic demo)',
      intendedService: shareRecipient,
      exportedAt: new Date().toISOString(),
      item: {
        kind: shareTarget.kind,
        entryDate: shareTarget.entryDate,
        createdAt: shareTarget.createdAt,
        sha256: shareTarget.sha256,
        text: shareTarget.text || undefined,
        fileName: shareTarget.fileName || undefined,
        dataUrl: shareTarget.dataUrl || undefined,
      },
    };

    const blob = new Blob([JSON.stringify(exportPacket, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consented-record-${shareTarget.entryDate || 'item'}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setShareTarget(null);
    setStatusMsg(`Prepared consented package for ${shareRecipient}. Nothing was auto-uploaded.`);
  };

  const handleEraseAll = async () => {
    await wipeVaultDb();
    setVaultKey(null);
    setItems([]);
    setPassphrase('');
    setHasExistingVault(false);
    setShowEraseConfirm(false);
    setStatusMsg('All vault data has been permanently erased from this device.');
  };

  if (!vaultKey) {
    return (
      <section className="card stack-md">
        <div>
          <h2 className="card-title">{t('vault.title')}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {t('vault.subtitle')}
          </p>
        </div>

        <form className="stack-sm" onSubmit={handleOpenVault}>
          <label className="field-label" htmlFor="vault-pass">
            {t('vault.passphraseLabel')}
          </label>
          <input
            id="vault-pass"
            type="password"
            className="input"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder={hasExistingVault ? 'Enter your vault passphrase' : 'Create a passphrase (min 4 chars)'}
            autoComplete="off"
          />

          {errorMsg && (
            <div className="emergency-strip" role="alert">
              {errorMsg}
            </div>
          )}
          {statusMsg && <div className="calm-note">{statusMsg}</div>}

          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <button type="submit" className="btn btn--primary">
              🔓 {t('vault.unlockBtn')}
            </button>

            {hasExistingVault && (
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => setShowEraseConfirm(true)}
              >
                🗑 {t('vault.eraseAll')}
              </button>
            )}
          </div>
        </form>

        {showEraseConfirm && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-card stack-md">
              <h3 className="card-title">{t('vault.eraseAll')}</h3>
              <p className="muted" style={{ margin: 0 }}>
                {t('vault.eraseConfirm')}
              </p>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => setShowEraseConfirm(false)}
                >
                  {t('vault.consentCancel')}
                </button>
                <button type="button" className="btn btn--danger" onClick={handleEraseAll}>
                  {t('vault.eraseAll')}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            {t('vault.title')}
          </h2>
          <button type="button" className="btn btn--outline btn--sm" onClick={handleLockVault}>
            🔒 {t('vault.lockBtn')}
          </button>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {t('vault.subtitle')}
        </p>

        {statusMsg && <div className="calm-note">{statusMsg}</div>}
        {errorMsg && (
          <div className="emergency-strip" role="alert">
            {errorMsg}
          </div>
        )}
      </section>

      <form className="card stack-sm" onSubmit={handleSaveNote}>
        <label className="field-label" htmlFor="vault-date">
          Date
        </label>
        <input
          id="vault-date"
          type="date"
          className="input"
          value={noteDate}
          onChange={(e) => setNoteDate(e.target.value)}
        />

        <label className="field-label" htmlFor="vault-note">
          {t('vault.addNote')}
        </label>
        <textarea
          id="vault-note"
          className="textarea"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder={t('vault.notePlaceholder')}
        />

        <div className="row-wrap">
          <button type="submit" className="btn btn--primary" disabled={saving || !noteText.trim()}>
            📝 {t('vault.saveItem')}
          </button>

          <label className="btn btn--outline" style={{ cursor: 'pointer' }}>
            📷 {t('vault.addPhoto')}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={handlePhotoSelect}
            />
          </label>

          <button
            type="button"
            className={`btn ${recording ? 'btn--danger' : 'btn--outline'}`}
            onClick={handleToggleVoiceRecord}
          >
            {recording ? `⏹ ${t('vault.stopRecord')}` : `🎙 ${t('vault.recordVoice')}`}
          </button>
        </div>
      </form>

      <section className="stack-sm">
        {items.map((item) => (
          <article key={item.id} className="card stack-sm">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <span className="badge badge--verified">
                {item.kind === 'photo' ? '🖼️ Photo' : item.kind === 'voice' ? '🎙️ Voice' : '📝 Note'} •{' '}
                {item.entryDate || item.createdAt.slice(0, 10)}
              </span>
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </div>

            {item.kind === 'note' && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.text}</p>}

            {item.kind === 'photo' && item.dataUrl && (
              <img
                src={item.dataUrl}
                alt={item.fileName || 'Encrypted vault photo'}
                style={{ width: '100%', maxHeight: 240, objectFit: 'contain', borderRadius: 10 }}
              />
            )}

            {item.kind === 'voice' && item.dataUrl && (
              <audio controls src={item.dataUrl} style={{ width: '100%' }} />
            )}

            <div className="muted" style={{ fontSize: '0.74rem', wordBreak: 'break-all' }}>
              <strong>{t('vault.hashLabel')}:</strong> {item.sha256}
            </div>

            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => setShareTarget(item)}
              >
                🤝 {t('vault.shareBtn')}
              </button>

              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => handleDeleteItem(item.id)}
              >
                🗑 Delete
              </button>
            </div>
          </article>
        ))}
      </section>

      <div className="card row-wrap" style={{ justifyContent: 'space-between' }}>
        <span className="muted">{t('youCanStop')}</span>
        <button
          type="button"
          className="btn btn--danger btn--sm"
          onClick={() => setShowEraseConfirm(true)}
        >
          🗑 {t('vault.eraseAll')}
        </button>
      </div>

      {shareTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card stack-md">
            <h3 className="card-title">{t('vault.consentTitle')}</h3>
            <p className="muted" style={{ margin: 0 }}>
              {t('vault.consentBody')}
            </p>
            <div>
              <label className="field-label" htmlFor="share-svc">
                Support Service (Synthetic Demo)
              </label>
              <select
                id="share-svc"
                className="select"
                value={shareRecipient}
                onChange={(e) => setShareRecipient(e.target.value)}
              >
                <option value="Addis One-Stop Support Centre (Synthetic)">
                  Addis One-Stop Support Centre (Synthetic)
                </option>
                <option value="Enat Women Legal Aid Clinic (Synthetic)">
                  Enat Women Legal Aid Clinic (Synthetic)
                </option>
                <option value="National GBV Helpline 7711 Desk (Synthetic)">
                  National GBV Helpline 7711 Desk (Synthetic)
                </option>
              </select>
            </div>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setShareTarget(null)}
              >
                {t('vault.consentCancel')}
              </button>
              <button type="button" className="btn btn--primary" onClick={handleConfirmShare}>
                {t('vault.consentConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEraseConfirm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card stack-md">
            <h3 className="card-title">{t('vault.eraseAll')}</h3>
            <p className="muted" style={{ margin: 0 }}>
              {t('vault.eraseConfirm')}
            </p>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setShowEraseConfirm(false)}
              >
                {t('vault.consentCancel')}
              </button>
              <button type="button" className="btn btn--danger" onClick={handleEraseAll}>
                {t('vault.eraseAll')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
