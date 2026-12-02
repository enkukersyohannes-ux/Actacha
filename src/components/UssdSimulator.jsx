import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { runLocalUssdFallback } from '../lib/ussdFallback';

function createSessionId() {
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function UssdSimulator() {
  const { t } = useTranslation();
  const [sessionId, setSessionId] = useState(() => createSessionId());
  const [ussdText, setUssdText] = useState('');
  const [screenOutput, setScreenOutput] = useState('Dial *123# to start simulated USSD session.');
  const [replyInput, setReplyInput] = useState('*123#');
  const [isActive, setIsActive] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [loading, setLoading] = useState(false);

  const callUssdFunction = async (nextText, currentSessionId) => {
    setLoading(true);
    let raw = '';

    try {
      if (!navigator.onLine) {
        throw new Error('offline');
      }
      const res = await fetch('/api/safe/ussd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: currentSessionId, text: nextText }),
      });
      const textBody = await res.text();
      if (!res.ok || (!textBody.startsWith('CON ') && !textBody.startsWith('END '))) {
        throw new Error('fallback');
      }
      raw = textBody;
    } catch {
      raw = runLocalUssdFallback(nextText);
    }

    const ended = raw.startsWith('END ');
    const display = raw.replace(/^(CON |END )/, '');
    setScreenOutput(display);
    setIsActive(true);
    setIsEnded(ended);
    setReplyInput('');
    setLoading(false);
  };

  const handleDialOrSend = async (e) => {
    e?.preventDefault();
    if (loading) return;

    const trimmed = replyInput.trim();
    if (!isActive || isEnded) {
      if (trimmed !== '*123#') {
        setScreenOutput('Simulated shortcode is *123#. Press Dial *123# to begin.');
        return;
      }
      const newSession = createSessionId();
      setSessionId(newSession);
      setUssdText('');
      await callUssdFunction('', newSession);
      return;
    }

    if (!trimmed) return;
    const nextText = ussdText ? `${ussdText}*${trimmed}` : trimmed;
    setUssdText(nextText);
    await callUssdFunction(nextText, sessionId);
  };

  const handleReset = () => {
    setSessionId(createSessionId());
    setUssdText('');
    setReplyInput('*123#');
    setIsActive(false);
    setIsEnded(false);
    setScreenOutput('Dial *123# to start simulated USSD session.');
  };

  const handleKeyPress = (key) => {
    if (isActive && !isEnded) {
      setReplyInput((prev) => `${prev}${key}`);
    } else if (replyInput === '*123#') {
      setReplyInput(key);
    } else {
      setReplyInput((prev) => `${prev}${key}`);
    }
  };

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            {t('ussd.title')}
          </h2>
          <span className="badge">Simulated • No live carrier</span>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {t('ussd.notice')}
        </p>
      </section>

      <section className="phone-frame" aria-label="Feature phone USSD simulator">
        <div style={{ textAlign: 'center', fontSize: '0.75rem', opacity: 0.8, marginBottom: 8 }}>
          SIMULATED FEATURE PHONE • *123#
        </div>

        <div className="phone-screen" role="status">
          {screenOutput}
        </div>

        <form className="stack-sm" onSubmit={handleDialOrSend}>
          <input
            type="text"
            className="input"
            value={replyInput}
            onChange={(e) => setReplyInput(e.target.value)}
            placeholder={isActive && !isEnded ? 'Enter option (e.g. 1)' : '*123#'}
            aria-label="USSD input"
          />

          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              style={{ color: '#fff', borderColor: '#5a6560' }}
              onClick={handleReset}
            >
              {t('ussd.resetBtn')}
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={loading}>
              {!isActive || isEnded ? t('ussd.dialBtn') : t('ussd.sendBtn')}
            </button>
          </div>
        </form>

        <div className="phone-keypad" style={{ marginTop: 10 }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
            <button
              key={k}
              type="button"
              className="phone-key"
              onClick={() => handleKeyPress(k)}
            >
              {k}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
