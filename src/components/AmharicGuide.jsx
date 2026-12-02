import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
} from '../lib/speech';
import {
  SYNTHETIC_SCENARIOS,
  hasImmediateDanger,
  matchFallbackAnswer,
} from '../data/syntheticData';

const GUIDE_TIMEOUT_MS = 8000;

export default function AmharicGuide({ onNavigateEnatSection }) {
  const { t, i18n } = useTranslation();
  const lang = ['am', 'om', 'ti', 'en'].includes(i18n.language) ? i18n.language : 'am';

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [showEmergency, setShowEmergency] = useState(false);
  const recognitionRef = useRef(null);

  const speechInputAvailable = isSpeechRecognitionSupported();
  const speechOutputAvailable = isSpeechSynthesisSupported();

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const dangerDetected = hasImmediateDanger(trimmed);
    if (dangerDetected) {
      setShowEmergency(true);
    }

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    let replyText = '';
    let isFallback = false;
    let emergencyFlag = dangerDetected;

    try {
      if (!navigator.onLine) {
        throw new Error('offline');
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), GUIDE_TIMEOUT_MS);

      const res = await fetch('/api/safe/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          lang,
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      window.clearTimeout(timeoutId);

      const data = await res.json();
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error || 'fallback');
      }

      replyText = data.reply;
      emergencyFlag = Boolean(data.emergency || dangerDetected);
    } catch {
      const scripted = matchFallbackAnswer(trimmed, lang);
      replyText = scripted.text;
      emergencyFlag = Boolean(scripted.emergency || dangerDetected);
      isFallback = true;
    }

    if (emergencyFlag) {
      setShowEmergency(true);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        isFallback,
      },
    ]);
    setLoading(false);
  };

  const handleToggleVoice = () => {
    if (!speechInputAvailable) {
      setVoiceNote(t('guide.voiceUnsupported'));
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    setVoiceNote('');
    setListening(true);
    recognitionRef.current = startVoiceRecognition({
      lang,
      onResult: (transcript) => {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: () => {
        setVoiceNote(t('guide.voiceUnsupported'));
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  return (
    <div className="stack-md">
      {showEmergency && (
        <section className="emergency-strip" role="alert">
          <strong>{t('emergencyTitle')}</strong>
          <div className="emergency-actions">
            <a className="emergency-link" href="tel:991">
              <span>🚨</span>
              <span>{t('emergencyPolice')}</span>
            </a>
            <a className="emergency-link" href="tel:7711">
              <span>📞</span>
              <span>{t('emergencyHelpline')}</span>
            </a>
          </div>
        </section>
      )}

      <section className="card stack-sm">
        <h2 className="card-title">{t('guide.title')}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {t('guide.intro')}
        </p>

        <div className="row-wrap" style={{ marginTop: 4 }}>
          <a className="btn btn--outline btn--sm" href="tel:7711" style={{ textDecoration: 'none' }}>
            📞 {t('emergencyHelpline')}
          </a>
          <a className="btn btn--outline btn--sm" href="tel:991" style={{ textDecoration: 'none' }}>
            🚨 {t('emergencyPolice')}
          </a>
        </div>
      </section>

      <section className="card stack-sm">
        <span className="field-label">{t('guide.scenariosTitle')}</span>
        <div className="chip-grid">
          {SYNTHETIC_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="chip-btn"
              onClick={() => sendMessage(sc.prompts[lang] || sc.prompts.en)}
              disabled={loading}
            >
              <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
                {sc.icon}
              </span>
              <span>{sc.labels[lang] || sc.labels.en}</span>
            </button>
          ))}
        </div>
      </section>

      {messages.length > 0 && (
        <section className="chat-list" aria-live="polite">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-bubble ${
                msg.role === 'user' ? 'chat-bubble--user' : 'chat-bubble--assistant'
              }`}
            >
              <div>{msg.content}</div>
              {msg.role === 'assistant' && (
                <div className="row-wrap" style={{ marginTop: 8 }}>
                  {msg.isFallback && <span className="badge">{t('guide.fallbackBadge')}</span>}
                  {speechOutputAvailable && (
                    <>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => speakText(msg.content, lang)}
                      >
                        🔊 {t('guide.readAloud')}
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={stopSpeaking}
                        aria-label="Stop reading"
                      >
                        ⏹
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <form
        className="card stack-sm"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
      >
        <textarea
          className="textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('guide.placeholder')}
          rows={3}
        />

        {voiceNote && <span className="muted">{voiceNote}</span>}

        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn--outline"
            onClick={handleToggleVoice}
          >
            <span aria-hidden="true">{listening ? '⏹' : '🎤'}</span>
            <span>{listening ? t('guide.stopSpeak') : t('guide.speak')}</span>
          </button>

          <button type="submit" className="btn btn--primary" disabled={loading || !input.trim()}>
            {loading ? '...' : t('guide.send')}
          </button>
        </div>
      </form>

      {onNavigateEnatSection && (
        <section className="card stack-sm" aria-label="Connect to Enat support sections">
          <span className="field-label">Direct Support Options (Your Choice)</span>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => onNavigateEnatSection('psychologist')}
            >
              💜 Psychologist Support
            </button>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => onNavigateEnatSection('nearby')}
            >
              📍 Nearby GPS & Shelters
            </button>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => onNavigateEnatSection('legal')}
            >
              ⚖️ Legal Help
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
