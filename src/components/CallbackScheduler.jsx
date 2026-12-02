import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const SAFE_DAYS = [
  { id: 'today_tomorrow', label: 'Today / Tomorrow' },
  { id: 'weekdays', label: 'Weekdays (Mon–Fri)' },
  { id: 'weekend', label: 'Weekend (Sat–Sun)' },
];

const SAFE_WINDOWS = [
  { id: '09:00-12:00', label: 'Morning (09:00–12:00)' },
  { id: '12:00-15:00', label: 'Midday (12:00–15:00)' },
  { id: '15:00-18:00', label: 'Afternoon (15:00–18:00)' },
  { id: '18:00-20:00', label: 'Evening (18:00–20:00)' },
];

const CONTACT_METHODS = [
  { id: 'voice_call', label: '📞 Neutral voice check-in' },
  { id: 'missed_call_ping', label: '🔔 Missed-call ping only' },
  { id: 'trusted_friend_code', label: '🤝 Trusted contact code word' },
  { id: 'ussd_alert', label: '📱 USSD callback prompt' },
];

function createAnonRef() {
  const bytes = new Uint8Array(4);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return `MSK-${hex}`;
}

export default function CallbackScheduler() {
  const { t, i18n } = useTranslation();
  const lang = ['am', 'om', 'ti', 'en'].includes(i18n.language) ? i18n.language : 'am';

  const [safeDay, setSafeDay] = useState(SAFE_DAYS[0].id);
  const [safeWindow, setSafeWindow] = useState(SAFE_WINDOWS[0].id);
  const [contactMethod, setContactMethod] = useState(CONTACT_METHODS[0].id);
  const [safeNote, setSafeNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState(null);
  const [modeBadge, setModeBadge] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    let anonRef = createAnonRef();
    let savedVia = 'Offline anonymous confirmation (no name stored)';

    if (navigator.onLine) {
      try {
        const res = await fetch('/api/safe/callbacks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            safeDay,
            safeWindow,
            contactMethod,
            language: lang,
            safeNote: safeNote.trim().slice(0, 120) || null,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.anonRef) anonRef = data.anonRef;
          savedVia = 'Saved anonymously on server (no name or account linked)';
        }
      } catch {
        // Keep offline confirmation
      }
    }

    setSubmittedRef({ anonRef, safeDay, safeWindow, contactMethod });
    setModeBadge(savedVia);
    setSafeNote('');
    setSubmitting(false);
  };

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <h2 className="card-title">{t('callback.title')}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {t('callback.subtitle')}
        </p>
      </section>

      {submittedRef ? (
        <section className="card stack-md" role="status">
          <h3 className="card-title" style={{ color: 'var(--primary)' }}>
            ✓ {t('callback.successTitle')}
          </h3>
          <div className="calm-note">
            <span>
              <strong>{t('callback.anonIdLabel')}:</strong> <code>{submittedRef.anonRef}</code>
            </span>
          </div>
          <div className="muted">
            Window: {submittedRef.safeDay} • {submittedRef.safeWindow} • {submittedRef.contactMethod}
          </div>
          <span className="badge badge--verified">{modeBadge}</span>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setSubmittedRef(null)}
          >
            Schedule another synthetic window
          </button>
        </section>
      ) : (
        <form className="card stack-md" onSubmit={handleSubmit}>
          <div>
            <label className="field-label" htmlFor="cb-day">
              {t('callback.dayLabel')}
            </label>
            <select
              id="cb-day"
              className="select"
              value={safeDay}
              onChange={(e) => setSafeDay(e.target.value)}
            >
              {SAFE_DAYS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="cb-window">
              {t('callback.timeLabel')}
            </label>
            <select
              id="cb-window"
              className="select"
              value={safeWindow}
              onChange={(e) => setSafeWindow(e.target.value)}
            >
              {SAFE_WINDOWS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="field-label">{t('callback.methodLabel')}</span>
            <div className="chip-grid">
              {CONTACT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip-btn ${contactMethod === m.id ? 'chip-btn--active' : ''}`}
                  onClick={() => setContactMethod(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="cb-note">
              {t('callback.noteLabel')}
            </label>
            <input
              id="cb-note"
              type="text"
              className="input"
              maxLength={120}
              value={safeNote}
              onChange={(e) => setSafeNote(e.target.value)}
              placeholder="e.g. Ask for 'Abeba's fabric order' (synthetic)"
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? '...' : t('callback.submit')}
          </button>
        </form>
      )}
    </div>
  );
}
