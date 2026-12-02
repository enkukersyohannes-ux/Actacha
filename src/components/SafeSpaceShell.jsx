import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { speakText, stopSpeaking } from '../lib/speech';
import { triggerHaptic } from '../lib/accessibility';

const INACTIVITY_TIMEOUT_MS = 120_000;
const SHAKE_DELTA_THRESHOLD = 26;

const SAFE_LANGUAGES = [
  { code: 'am', label: 'አማርኛ' },
  { code: 'en', label: 'English' },
  { code: 'om', label: 'Afaan Oromoo' },
  { code: 'ti', label: 'ትግርኛ' },
];

export default function SafeSpaceShell({ prefs, onPanicExit, renderSection }) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('guide');
  const lastCornerTapRef = useRef(0);
  const lastAccelRef = useRef({ x: null, y: null, z: null });

  // Auto-lock on inactivity
  useEffect(() => {
    let timerId = window.setTimeout(onPanicExit, INACTIVITY_TIMEOUT_MS);
    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(onPanicExit, INACTIVITY_TIMEOUT_MS);
    };
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timerId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [onPanicExit]);

  // Shake-to-exit detection
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return undefined;
    const onMotion = (event) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      const prev = lastAccelRef.current;
      if (prev.x !== null) {
        const delta =
          Math.abs(acc.x - prev.x) + Math.abs(acc.y - prev.y) + Math.abs(acc.z - prev.z);
        if (delta > SHAKE_DELTA_THRESHOLD) {
          onPanicExit();
          return;
        }
      }
      lastAccelRef.current = { x: acc.x, y: acc.y, z: acc.z };
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [onPanicExit]);

  const handleCornerTap = () => {
    const now = Date.now();
    if (now - lastCornerTapRef.current < 400) {
      onPanicExit();
    }
    lastCornerTapRef.current = now;
  };

  const handleReadSafeScreen = () => {
    triggerHaptic(prefs?.haptics, [25]);
    const el = document.getElementById('safe-space-main');
    const txt = el?.innerText?.slice(0, 750) || t('youCanStop');
    speakText(txt, i18n.language === 'en' ? 'en' : 'am');
  };

  const tabs = [
    { id: 'guide', icon: '💬', label: t('safeNav.guide') },
    { id: 'vault', icon: '🔒', label: t('safeNav.vault') },
    { id: 'callback', icon: '📞', label: t('safeNav.callback') },
    { id: 'services', icon: '📍', label: t('safeNav.services') },
    { id: 'ussd', icon: '📱', label: t('safeNav.ussd') },
  ];

  return (
    <div className="app-frame" role="region" aria-label="Safe Space">
      <button
        type="button"
        className="corner-panic-zone"
        onClick={handleCornerTap}
        onDoubleClick={onPanicExit}
        aria-label="Quick corner exit to weather page"
        title="Double-tap corner to exit"
      />

      <div className="ethiopia-ribbon" role="status">
        <span className="ribbon-pill">DEMO</span>
        <span>{t('demoBanner')}</span>
      </div>

      <header className="site-header">
        <div className="header-inner" style={{ padding: '10px 14px' }}>
          <div>
            <strong style={{ color: 'var(--primary)' }}>{t('appTitle')}</strong>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              {t('youCanStop')}
            </div>
          </div>

          <div className="header-actions">
            <select
              className="select"
              style={{ width: 'auto', minHeight: 48, padding: '6px 10px' }}
              aria-label="Safe Space Language"
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
            >
              {SAFE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => {
                triggerHaptic(prefs?.haptics, [60]);
                stopSpeaking();
                onPanicExit();
              }}
            >
              ✕ {t('quickExit')}
            </button>
          </div>
        </div>
      </header>

      <main id="safe-space-main" className="main-area" tabIndex={-1}>
        <div className="calm-note">
          <span aria-hidden="true">🌿</span>
          <span style={{ flex: 1 }}>{t('panicHint')}</span>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={handleReadSafeScreen}
          >
            🔊 {t('a11y.readAloud')}
          </button>
        </div>

        {renderSection(activeTab, setActiveTab)}
      </main>

      <nav className="bottom-nav" aria-label="Safe Space sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`nav-item ${activeTab === tab.id ? 'nav-item--active' : ''}`}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => {
              triggerHaptic(prefs?.haptics, [20]);
              setActiveTab(tab.id);
            }}
          >
            <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
