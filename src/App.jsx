import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiRequest } from './lib/api';
import { speakText } from './lib/speech';
import { triggerHaptic } from './lib/accessibility';
import LandingPage from './components/LandingPage';
import WeatherView from './components/WeatherView';
import AuthScreen from './components/AuthScreen';
import DashboardShell from './components/DashboardShell';
import CalculatorTool from './components/CalculatorTool';
import SettingsPanel from './components/SettingsPanel';
import PsychologistSection from './components/PsychologistSection';
import LegalHelpSection from './components/LegalHelpSection';
import NearbyGpsSection from './components/NearbyGpsSection';
import EnatLoanSection from './components/EnatLoanSection';
import SafeSpaceShell from './components/SafeSpaceShell';
import AmharicGuide from './components/AmharicGuide';
import EvidenceVault from './components/EvidenceVault';
import CallbackScheduler from './components/CallbackScheduler';
import ServiceFinder from './components/ServiceFinder';
import UssdSimulator from './components/UssdSimulator';

export default function App() {
  const { t, i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState(null); // null | 'login' | 'register'
  const [activeTab, setActiveTab] = useState('home');
  const [sosOpen, setSosOpen] = useState(false);
  const [sosLinkMsg, setSosLinkMsg] = useState('');
  const [safeSpaceOpen, setSafeSpaceOpen] = useState(false);
  const [safeSpaceEpoch, setSafeSpaceEpoch] = useState(0);
  const [panicLanding, setPanicLanding] = useState(false);

  const [prefs, setPrefs] = useState({
    preferredLanguage: 'en',
    accessibilityMode: false,
    largeText: false,
    highContrast: false,
    darkMode: false,
    haptics: true,
  });

  useEffect(() => {
    document.title = 'Enat • እናት';
    apiRequest('/api/auth/me')
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          setPrefs((prev) => ({
            ...prev,
            preferredLanguage: res.user.preferredLanguage || 'en',
            accessibilityMode: Boolean(res.user.accessibilityMode),
            largeText: Boolean(res.user.largeText),
            highContrast: Boolean(res.user.highContrast),
            darkMode: Boolean(res.user.darkMode),
          }));
          i18n.changeLanguage(res.user.preferredLanguage || 'en');
        }
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, [i18n]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.darkMode ? 'dark' : 'light');
    root.setAttribute('data-contrast', prefs.highContrast ? 'high' : 'normal');
    root.setAttribute('data-large-text', prefs.largeText ? 'true' : 'false');
    root.setAttribute('data-a11y-mode', prefs.accessibilityMode ? 'true' : 'false');
    root.lang = prefs.preferredLanguage || 'en';
  }, [prefs]);

  const handleAuthSuccess = useCallback(
    (loggedInUser) => {
      setUser(loggedInUser);
      setAuthMode(null);
      setPanicLanding(false);
      setActiveTab('home');
      const nextPrefs = {
        preferredLanguage: loggedInUser.preferredLanguage || 'en',
        accessibilityMode: Boolean(loggedInUser.accessibilityMode),
        largeText: Boolean(loggedInUser.largeText),
        highContrast: Boolean(loggedInUser.highContrast),
        darkMode: Boolean(loggedInUser.darkMode),
        haptics: true,
      };
      setPrefs(nextPrefs);
      i18n.changeLanguage(nextPrefs.preferredLanguage);
    },
    [i18n]
  );

  const handleUpdatePrefs = async (patch) => {
    const updated = { ...prefs, ...patch };
    setPrefs(updated);
    if (user) {
      try {
        const res = await apiRequest('/api/auth/preferences', {
          method: 'PATCH',
          body: JSON.stringify(updated),
        });
        if (res?.user) setUser(res.user);
      } catch {
        // Keep local preference state if briefly offline
      }
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    setActiveTab('home');
    setAuthMode(null);
  };

  const handleSpeak = (text) => {
    triggerHaptic(prefs.haptics, [25]);
    speakText(text, prefs.preferredLanguage || i18n.language);
  };

  const handleOpenSos = () => {
    triggerHaptic(prefs.haptics, [120, 60, 120]);
    setSosLinkMsg('');
    setSosOpen(true);
  };

  const handleShareSosLocation = () => {
    if (!navigator.geolocation) {
      setSosLinkMsg('GPS unavailable. You can still call 991 or 7711 immediately.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        const mapsUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
        const msg = encodeURIComponent(`SOS! I need help. My location: ${mapsUrl}`);
        setSosLinkMsg(`sms:?body=${msg}|https://wa.me/?text=${msg}`);
      },
      () => {
        setSosLinkMsg('Location permission denied. Call 991 or 7711 directly.');
      },
      { timeout: 6000 }
    );
  };

  const handleOpenSafeSpace = useCallback(() => {
    setSafeSpaceEpoch((n) => n + 1);
    setSafeSpaceOpen(true);
    setPanicLanding(false);
  }, []);

  const handleSafeSpacePanicExit = useCallback(() => {
    setSafeSpaceOpen(false);
    setSafeSpaceEpoch((n) => n + 1);
    setAuthMode(null);
    setActiveTab('home');
    setPanicLanding(true);
    document.title = 'Enat • እናት';
  }, []);

  const sosLinks = sosLinkMsg.includes('|') ? sosLinkMsg.split('|') : null;

  const sosModal = sosOpen && (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sos-title">
      <div className="modal-card stack-md">
        <h2 id="sos-title" className="card-title" style={{ color: 'var(--sos)' }}>
          🚨 {t('sos.title')}
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          {t('sos.body')}
        </p>
        <a className="btn btn--danger" href="tel:991">
          🚔 {t('sos.police')}
        </a>
        <a className="btn btn--danger" href="tel:7711">
          📞 {t('sos.helpline')}
        </a>
        <button type="button" className="btn btn--secondary" onClick={handleShareSosLocation}>
          📍 {t('sos.shareGps')}
        </button>

        {sosLinks && (
          <div className="row-wrap">
            <a className="btn btn--outline" href={sosLinks[0]}>
              💬 Send SMS
            </a>
            <a
              className="btn btn--outline"
              href={sosLinks[1]}
              target="_blank"
              rel="noopener noreferrer"
            >
              💚 Send WhatsApp
            </a>
          </div>
        )}
        {sosLinkMsg && !sosLinks && <div className="alert alert--info">{sosLinkMsg}</div>}

        <button type="button" className="btn btn--outline" onClick={() => setSosOpen(false)}>
          {t('sos.close')}
        </button>
      </div>
    </div>
  );

  if (safeSpaceOpen) {
    return (
      <SafeSpaceShell
        key={safeSpaceEpoch}
        prefs={prefs}
        onPanicExit={handleSafeSpacePanicExit}
        renderSection={(safeTab, setSafeTab) => {
          if (safeTab === 'guide') {
            return (
              <AmharicGuide
                onNavigateEnatSection={(targetTab) => {
                  setSafeSpaceOpen(false);
                  setSafeSpaceEpoch((n) => n + 1);
                  setPanicLanding(false);
                  setActiveTab(targetTab);
                }}
              />
            );
          }
          if (safeTab === 'vault') return <EvidenceVault />;
          if (safeTab === 'callback') return <CallbackScheduler />;
          if (safeTab === 'services') return <ServiceFinder />;
          return <UssdSimulator onGoSection={(tab) => setSafeTab(tab)} />;
        }}
      />
    );
  }

  // Public Enat Plus-inspired Landing Page (when logged out, or right after Panic Exit)
  if (!authChecked) {
    return (
      <div className="app-frame" style={{ padding: 24 }}>
        <div className="card">Loading Enat • እናት...</div>
      </div>
    );
  }

  if ((!user || panicLanding) && !authMode) {
    return (
      <>
        <a href="#main-content" className="skip-link">
          {t('a11y.skipToMain')}
        </a>
        <LandingPage
          user={panicLanding ? null : user}
          onGetStarted={() => {
            setPanicLanding(false);
            setAuthMode('register');
          }}
          onSignIn={() => {
            setPanicLanding(false);
            if (user) {
              setAuthMode(null);
            } else {
              setAuthMode('login');
            }
          }}
          onOpenDashboard={() => setPanicLanding(false)}
          onSpeak={handleSpeak}
          onOpenSos={handleOpenSos}
        />
        {sosModal}
      </>
    );
  }

  return (
    <div className="app-frame">
      <a href="#main-content" className="skip-link">
        {t('a11y.skipToMain')}
      </a>

      <div className="ethiopia-ribbon">
        <span className="ribbon-pill">DEMO</span>
        <span>{t('demoNotice')}</span>
      </div>

      <header className="site-header">
        <div className="header-inner" style={{ padding: '10px 14px' }}>
          <div className="brand-wrap">
            <span className="brand-logo" aria-hidden="true">
              እ
            </span>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-name">{t('appName')}</h1>
                <span className="bilingual-tag">Enat • እናት</span>
              </div>
              <span className="muted" style={{ fontSize: '0.72rem' }}>
                {t('tagline')}
              </span>
            </div>
          </div>

          <div className="header-actions">
            <select
              className="select"
              style={{ width: 'auto', minHeight: 48, padding: '6px 10px' }}
              aria-label="Language"
              value={i18n.language}
              onChange={(e) => {
                const lang = e.target.value;
                i18n.changeLanguage(lang);
                handleUpdatePrefs({ preferredLanguage: lang });
              }}
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
            </select>

            <button type="button" className="sos-btn" onClick={handleOpenSos}>
              <span aria-hidden="true">🚨</span>
              <span>{t('sos.button')}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main-area" tabIndex={-1}>
        {user ? (
          <DashboardShell
            user={user}
            prefs={prefs}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenSos={handleOpenSos}
            renderScreen={(tab) => {
              if (tab === 'weather') {
                return <WeatherView userName={user.fullName} onSpeak={handleSpeak} />;
              }
              if (tab === 'psychologist') {
                return <PsychologistSection onOpenSos={handleOpenSos} onSpeak={handleSpeak} />;
              }
              if (tab === 'legal') {
                return <LegalHelpSection onSpeak={handleSpeak} />;
              }
              if (tab === 'nearby') {
                return <NearbyGpsSection onSpeak={handleSpeak} />;
              }
              if (tab === 'loan') {
                return <EnatLoanSection user={user} onSpeak={handleSpeak} />;
              }
              if (tab === 'calculator') {
                return (
                  <CalculatorTool
                    onHaptic={() => triggerHaptic(prefs.haptics, [20])}
                    onUnlockSafeSpace={handleOpenSafeSpace}
                  />
                );
              }
              if (tab === 'settings') {
                return (
                  <SettingsPanel
                    user={user}
                    prefs={prefs}
                    onUpdatePrefs={handleUpdatePrefs}
                    onLogout={handleLogout}
                    onSpeak={handleSpeak}
                  />
                );
              }
              return null;
            }}
          />
        ) : (
          <AuthScreen
            key={authMode}
            initialMode={authMode === 'register' ? 'register' : 'login'}
            onSuccess={handleAuthSuccess}
            onBack={() => setAuthMode(null)}
            onSpeak={handleSpeak}
          />
        )}
      </main>

      {sosModal}
    </div>
  );
}
