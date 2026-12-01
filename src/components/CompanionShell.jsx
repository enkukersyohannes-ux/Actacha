import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const INACTIVITY_TIMEOUT_MS = 120_000; // 2 minutes auto-lock
const SHAKE_DELTA_THRESHOLD = 26;

const LANGUAGES = [
  { code: 'am', label: 'አማርኛ' },
  { code: 'om', label: 'Afaan Oromoo' },
  { code: 'ti', label: 'ትግርኛ' },
  { code: 'en', label: 'English' },
];

export default function CompanionShell({ onPanicExit, renderTab }) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('guide');
  const lastCornerTapRef = useRef(0);
  const lastAccelRef = useRef({ x: null, y: null, z: null });

  // Always keep tab title neutral ("Simple Calc") even while unlocked
  useEffect(() => {
    document.title = 'Simple Calc';
  }, []);

  // Inactivity auto-lock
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

  // Shake detection via devicemotion (gracefully ignored if unsupported)
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return undefined;

    const handleMotion = (event) => {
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

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [onPanicExit]);

  const handleCornerTap = () => {
    const now = Date.now();
    if (now - lastCornerTapRef.current < 400) {
      onPanicExit();
    }
    lastCornerTapRef.current = now;
  };

  const tabs = [
    { id: 'guide', icon: '💬', label: t('nav.guide') },
    { id: 'vault', icon: '🔒', label: t('nav.vault') },
    { id: 'callback', icon: '📞', label: t('nav.callback') },
    { id: 'services', icon: '📍', label: t('nav.services') },
    { id: 'ussd', icon: '📱', label: t('nav.ussd') },
  ];

  return (
    <div className="companion-shell">
      {/* Invisible double-tap corner panic zone (top-left) */}
      <button
        type="button"
        className="corner-panic-zone"
        onClick={handleCornerTap}
        onDoubleClick={onPanicExit}
        aria-label="Quick corner exit"
        title="Double-tap to exit"
      />

      <div className="demo-banner" role="status">
        {t('demoBanner')}
      </div>

      <header className="companion-header">
        <div className="brand-group">
          <span className="brand-title">{t('appTitle')}</span>
          <span className="brand-subtitle">{t('appSubtitle')}</span>
        </div>

        <div className="header-actions">
          <select
            className="lang-select"
            aria-label="Language"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>

          <button type="button" className="quick-exit-btn" onClick={onPanicExit}>
            <span aria-hidden="true">✕</span>
            <span>{t('quickExit')}</span>
          </button>
        </div>
      </header>

      <main className="companion-main">
        <div className="calm-note">
          <span aria-hidden="true">🌿</span>
          <span>{t('panicHint')}</span>
        </div>

        {renderTab(activeTab, setActiveTab)}
      </main>

      <nav className="bottom-nav" aria-label="Companion sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`nav-item ${activeTab === tab.id ? 'nav-item--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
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
