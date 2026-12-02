import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isSpeechRecognitionSupported,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
} from '../lib/speech';
import { parseVoiceCommand, triggerHaptic } from '../lib/accessibility';
import { apiRequest } from '../lib/api';

const DASHBOARD_CARDS = [
  { id: 'weather', icon: '🌤️', cls: 'dash-card--weather', desc: 'Live forecast & city search' },
  { id: 'psychologist', icon: '💜', cls: 'dash-card--psychologist', desc: 'Counsellors, chat & help now' },
  { id: 'legal', icon: '⚖️', cls: 'dash-card--legal', desc: 'Private lawyers & free legal aid' },
  { id: 'nearby', icon: '📍', cls: 'dash-card--nearby', desc: 'GPS map & voice directions' },
  { id: 'loan', icon: '🏦', cls: 'dash-card--loan', desc: 'Enat loan calculator & tracker' },
  { id: 'calculator', icon: '🧮', cls: 'dash-card--calculator', desc: 'Everyday quick calculator' },
  { id: 'settings', icon: '⚙️', cls: 'dash-card--settings', desc: 'Accessibility, voice & theme' },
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [weatherHero, setWeatherHero] = useState({ temp: 21, city: 'Addis Ababa' });
  const [recentActivity, setRecentActivity] = useState([]);
  const recRef = useRef(null);

  const lang = i18n.language === 'am' ? 'am' : 'en';

  useEffect(() => {
    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=9.03&longitude=38.74&current=temperature_2m&timezone=auto'
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.current?.temperature_2m !== undefined) {
          setWeatherHero({ temp: Math.round(d.current.temperature_2m), city: 'Addis Ababa' });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    Promise.all([apiRequest('/api/requests'), apiRequest('/api/loans')])
      .then(([reqRes, loanRes]) => {
        const items = [];
        for (const r of (reqRes.requests || []).slice(0, 3)) {
          items.push({
            id: `req-${r.id}`,
            title: `${r.provider_name || 'Support Provider'} (${r.request_type})`,
            date: r.created_at?.slice(0, 10),
            pillType: 'logged',
          });
        }
        for (const l of (loanRes.loans || []).slice(0, 3)) {
          items.push({
            id: `loan-${l.id}`,
            title: `Enat Loan: ${Number(l.amount_etb).toLocaleString()} ETB`,
            date: l.created_at?.slice(0, 10),
            pillType:
              l.status === 'Approved (Demo)'
                ? 'approved'
                : l.status === 'Under Review'
                  ? 'pending'
                  : 'logged',
          });
        }
        setRecentActivity(items);
      })
      .catch(() => {});
  }, [activeTab]);

  const handleSelectTab = (tabId) => {
    triggerHaptic(prefs.haptics, [25]);
    setNotifOpen(false);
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

  const greetingPrefix = lang === 'am' ? 'ጤና ይስጥልኝ' : 'Welcome';

  const bottomTabs = [
    { id: 'home', icon: '🏠', label: t('nav.home') },
    { id: 'servicesHub', icon: '🤝', label: t('nav.servicesHub') },
    { id: 'nearby', icon: '📍', label: t('nav.nearby') },
    { id: 'loan', icon: '🏦', label: t('nav.loan') },
    { id: 'more', icon: '⋯', label: t('nav.more') },
  ];

  const isBottomActive = (id) => {
    if (id === 'servicesHub') {
      return activeTab === 'servicesHub' || activeTab === 'psychologist' || activeTab === 'legal';
    }
    if (id === 'more') {
      return (
        activeTab === 'more' ||
        activeTab === 'calculator' ||
        activeTab === 'settings' ||
        activeTab === 'weather'
      );
    }
    return activeTab === id;
  };

  return (
    <>
      {/* Greeting Header with Notification Bell */}
      <section className="card stack-sm" role="region" aria-label="Dashboard greeting and voice controls">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="row-wrap">
              <strong style={{ fontSize: '1.1rem' }}>
                {greetingPrefix}, {user.fullName}
              </strong>
              <span className="status-pill status-pill--confirmed">✓ {t('status.normal')}</span>
            </div>
            <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>
              {t('dashboard.subtitle')}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {activeTab !== 'home' && (
              <button
                type="button"
                className="btn btn--outline btn--sm"
                style={{ whiteSpace: 'nowrap' }}
                onClick={() => handleSelectTab('home')}
              >
                ← {t('nav.home')}
              </button>
            )}

            <button
              type="button"
              className="notif-btn"
              aria-expanded={notifOpen}
              aria-label="Notifications and recent activity"
              onClick={() => setNotifOpen((o) => !o)}
            >
              <span aria-hidden="true">🔔</span>
              {recentActivity.length > 0 && <span className="notif-dot" />}
            </button>
          </div>
        </div>

        {notifOpen && (
          <div className="alert alert--info" role="status">
            <span>🔔</span>
            <span>
              {recentActivity.length === 0
                ? 'No recent notifications yet.'
                : `You have ${recentActivity.length} logged activity item(s) below.`}
            </span>
          </div>
        )}

        <div className="row-wrap">
          <button type="button" className="btn btn--outline btn--sm" onClick={handleReadScreen}>
            🔊 {t('a11y.readAloud')}
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => stopSpeaking()}>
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
      </section>

      {activeTab === 'home' ? (
        <div className="stack-md">
          {/* Today's Weather Hero Card */}
          <button
            type="button"
            className="weather-hero stack-sm"
            style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
            onClick={() => handleSelectTab('weather')}
          >
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, opacity: 0.92 }}>
                TODAY&apos;S WEATHER • የዛሬ አየር ሁኔታ
              </span>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
                📍 {weatherHero.city}
              </span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 900 }}>
              🌤️ {weatherHero.temp}°C — Tap for hourly & 5-day forecast →
            </div>
          </button>

          {/* 2-Column Large Rounded Cards */}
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

          {/* Recent Activity List with Status Pills */}
          <section className="card stack-sm" aria-label="Recent activity">
            <h2 className="card-title" style={{ margin: 0 }}>
              📋 Recent Activity • የቅርብ ጊዜ እንቅስቃሴ
            </h2>
            {recentActivity.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Your bookings, legal requests, and Enat loan updates appear here.
              </p>
            ) : (
              recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="row-wrap"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--surface-soft)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <span>
                    <strong>{item.title}</strong>
                    <br />
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      {item.date}
                    </span>
                  </span>
                  <span
                    className={`status-pill ${
                      item.pillType === 'approved'
                        ? 'status-pill--confirmed'
                        : item.pillType === 'pending'
                          ? 'status-pill--pending'
                          : ''
                    }`}
                  >
                    {item.pillType === 'approved' ? '✅' : item.pillType === 'pending' ? '⏳' : '📝'}{' '}
                    {t(`status.${item.pillType}`)}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      ) : activeTab === 'servicesHub' ? (
        <section className="stack-md" aria-label="Support Services">
          <div className="card stack-sm">
            <h2 className="card-title" style={{ margin: 0 }}>
              🤝 Support Services • የድጋፍ አገልግሎቶች
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Choose Psychologist counselling or Legal Help representation.
            </p>
            <div className="dash-grid">
              <button
                type="button"
                className="dash-card dash-card--psychologist"
                onClick={() => handleSelectTab('psychologist')}
              >
                <span className="dash-icon" aria-hidden="true">💜</span>
                <div>
                  <div className="dash-title">{t('nav.psychologist')}</div>
                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    Counsellors, private chat & callbacks
                  </div>
                </div>
              </button>
              <button
                type="button"
                className="dash-card dash-card--legal"
                onClick={() => handleSelectTab('legal')}
              >
                <span className="dash-icon" aria-hidden="true">⚖️</span>
                <div>
                  <div className="dash-title">{t('nav.legal')}</div>
                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    Private lawyers & free legal aid
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>
      ) : activeTab === 'more' ? (
        <section className="stack-md" aria-label="More tools">
          <div className="card stack-sm">
            <h2 className="card-title" style={{ margin: 0 }}>
              ⋯ More Tools • ተጨማሪ
            </h2>
            <div className="dash-grid">
              <button
                type="button"
                className="dash-card dash-card--calculator"
                onClick={() => handleSelectTab('calculator')}
              >
                <span className="dash-icon" aria-hidden="true">🧮</span>
                <div className="dash-title">{t('nav.calculator')}</div>
              </button>
              <button
                type="button"
                className="dash-card dash-card--weather"
                onClick={() => handleSelectTab('weather')}
              >
                <span className="dash-icon" aria-hidden="true">🌤️</span>
                <div className="dash-title">{t('nav.weather')}</div>
              </button>
              <button
                type="button"
                className="dash-card dash-card--settings"
                onClick={() => handleSelectTab('settings')}
              >
                <span className="dash-icon" aria-hidden="true">⚙️</span>
                <div className="dash-title">{t('nav.settings')}</div>
              </button>
            </div>
          </div>
        </section>
      ) : (
        renderScreen(activeTab)
      )}

      <nav className="bottom-nav" aria-label="Primary bottom navigation">
        {bottomTabs.map((item) => {
          const active = isBottomActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active ? 'nav-item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleSelectTab(item.id)}
            >
              <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
