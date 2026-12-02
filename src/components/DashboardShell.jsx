import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isSpeechRecognitionSupported,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
} from '../lib/speech';
import { parseVoiceCommand, triggerHaptic } from '../lib/accessibility';

const DASHBOARD_CARDS = [
  { id: 'weather', icon: '🌤️', cls: 'dash-card--weather', desc: 'Live forecast & city search' },
  { id: 'psychologist', icon: '💜', cls: 'dash-card--psychologist', desc: 'Private counsellors, chat & help now' },
  { id: 'legal', icon: '⚖️', cls: 'dash-card--legal', desc: 'Private lawyers & free legal aid' },
  { id: 'nearby', icon: '📍', cls: 'dash-card--nearby', desc: 'Map, hospitals, police, voice directions' },
  { id: 'loan', icon: '🏦', cls: 'dash-card--loan', desc: 'Enat loan calculator & tracker' },
  { id: 'calculator', icon: '🧮', cls: 'dash-card--calculator', desc: 'Quick everyday calculator' },
  { id: 'settings', icon: '⚙️', cls: 'dash-card--settings', desc: 'Accessibility, voice & dark mode' },
];

export default function DashboardShell({
  user,
  prefs,
  activeTab,
  setActiveTab,
  onOpenSos,
  renderScreen,
}) {
  const { t, i18n } = useTranslation();
  const [listening, setListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const recRef = useRef(null);

  const lang = i18n.language === 'en' ? 'en' : 'am';

  const handleSelectTab = (tabId) => {
    triggerHaptic(prefs.haptics, [25]);
    setActiveTab(tabId);
  };

  const handleReadScreen = () => {
    triggerHaptic(prefs.haptics, [30]);
    const mainEl = document.getElementById('main-content');
    const text = mainEl?.innerText?.slice(0, 800) || t('dashboard.subtitle');
    speakText(text, lang);
  };

  const handleVoiceCommand = () => {
    if (!isSpeechRecognitionSupported()) {
      setVoiceFeedback('Voice recognition is unavailable in this browser. Use touch or screen reader.');
      return;
    }

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    setVoiceFeedback('');
    setListening(true);
    recRef.current = startVoiceRecognition({
      lang,
      onResult: (transcript) => {
        const parsed = parseVoiceCommand(transcript);
        if (!parsed) {
          setVoiceFeedback(`Heard "${transcript}". Try "open weather", "call lawyer", or "open sos".`);
          return;
        }
        if (parsed.action === 'sos') {
          onOpenSos();
          setVoiceFeedback('Opening emergency SOS panel.');
        } else if (parsed.action === 'read') {
          handleReadScreen();
        } else if (parsed.action === 'navigate') {
          handleSelectTab(parsed.tab);
          setVoiceFeedback(`Opened ${parsed.tab}.`);
        }
      },
      onError: () => {
        setVoiceFeedback('Could not capture voice command. Please try again.');
        setListening(false);
      },
      onEnd: () => setListening(false),
    });
  };

  const bottomTabs = [
    { id: 'home', icon: '🏠', label: t('nav.home') },
    { id: 'weather', icon: '🌤️', label: t('nav.weather') },
    { id: 'nearby', icon: '📍', label: t('nav.nearby') },
    { id: 'loan', icon: '🏦', label: t('nav.loan') },
    { id: 'settings', icon: '⚙️', label: t('nav.settings') },
  ];

  return (
    <>
      <div className="card stack-sm" role="region" aria-label="Voice and screen reader controls">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <strong>
              {t('dashboard.welcome')}, {user.fullName}
            </strong>
            <div className="muted" style={{ fontSize: '0.85rem' }}>
              {t('dashboard.subtitle')}
            </div>
          </div>
          {activeTab !== 'home' && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => handleSelectTab('home')}
            >
              ← {t('nav.home')}
            </button>
          )}
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleReadScreen}>
            🔊 {t('a11y.readAloud')}
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => stopSpeaking()}
          >
            ⏹ {t('a11y.stopReading')}
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={handleVoiceCommand}>
            🎤 {listening ? t('dashboard.voiceListening') : t('dashboard.voiceBtn')}
          </button>
        </div>

        {voiceFeedback && (
          <div className="alert alert--info" role="status" aria-live="polite">
            {voiceFeedback}
          </div>
        )}
      </div>

      {activeTab === 'home' ? (
        <section aria-label="Dashboard modules">
          <div className="dash-grid">
            {DASHBOARD_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                className={`dash-card ${card.cls}`}
                onClick={() => handleSelectTab(card.id)}
              >
                <span className="dash-icon" aria-hidden="true">
                  {card.icon}
                </span>
                <div>
                  <div className="dash-title">{t(`nav.${card.id}`)}</div>
                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    {card.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        renderScreen(activeTab)
      )}

      <nav className="bottom-nav" aria-label="Primary bottom navigation">
        {bottomTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${activeTab === item.id ? 'nav-item--active' : ''}`}
            aria-current={activeTab === item.id ? 'page' : undefined}
            onClick={() => handleSelectTab(item.id)}
          >
            <span aria-hidden="true" style={{ fontSize: '1.2rem' }}>
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
