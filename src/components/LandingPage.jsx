import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import WeatherView from './WeatherView';

const SHOWCASE_TABS = [
  { id: 'dashboard', label: '📱 Dashboard' },
  { id: 'weather', label: '🌤️ Weather' },
  { id: 'loan', label: '🏦 Enat Loan' },
];

const FEATURE_CARDS = [
  {
    icon: '🌤️',
    title: 'Weather • የአየር ሁኔታ',
    desc: 'Live Open-Meteo current conditions, 12-hour forecast, 5-day outlook, and city search.',
  },
  {
    icon: '💜',
    title: 'Psychologist • ስነ-ልቦና',
    desc: 'Individual counsellors and organizations with private chat, booking, and safe callbacks.',
  },
  {
    icon: '⚖️',
    title: 'Legal Help • ሕጋዊ ድጋፍ',
    desc: 'Private lawyers and free government legal aid filtered by city, case type, and language.',
  },
  {
    icon: '📍',
    title: 'Nearby GPS • አቅራቢያ',
    desc: 'OpenStreetMap hospitals, police, shelters, SMS/WhatsApp share, and voice directions.',
  },
  {
    icon: '🏦',
    title: 'Enat Loan • የእናት ብድር',
    desc: 'Eligibility checker, monthly payment calculator, application form, and progress tracker.',
  },
  {
    icon: '♿',
    title: 'Accessibility • ተደራሽነት',
    desc: 'TalkBack landmarks, Amharic & English voice commands, large text, high contrast, and zoom.',
  },
];

export default function LandingPage({
  user,
  onGetStarted,
  onSignIn,
  onOpenDashboard,
  onSpeak,
  onOpenSos,
}) {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showcaseTab, setShowcaseTab] = useState('dashboard');

  const hr = new Date().getHours();
  const greeting =
    hr < 12
      ? 'Good morning • እንደምን አደሩ'
      : hr < 18
        ? 'Good afternoon • እንደምን ዋሉ'
        : 'Good evening • እንደምን አመሹ';

  return (
    <div className="landing-shell">
      <div className="ethiopia-ribbon">
        <span className="ribbon-pill">ኢትዮጵያ 🇪🇹</span>
        <span>{t('landing.ribbon')}</span>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <a href="#top" className="brand-wrap">
            <span className="brand-logo" aria-hidden="true">
              እ
            </span>
            <div>
              <div className="brand-title-row">
                <span className="brand-name">Enat</span>
                <span className="bilingual-tag">እናት</span>
              </div>
              <span className="muted" style={{ fontSize: '0.72rem' }}>
                {t('tagline')}
              </span>
            </div>
          </a>

          <nav className="header-nav" aria-label="Landing sections">
            <a href="#showcase">Weather</a>
            <a href="#features">Services</a>
            <a href="#safety">Safety</a>
          </nav>

          <div className="header-actions">
            <select
              className="select"
              style={{ width: 'auto', minHeight: 48, padding: '6px 10px' }}
              aria-label="Language"
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
            </select>

            {user ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                style={{ whiteSpace: 'nowrap' }}
                onClick={onOpenDashboard}
              >
                🏠 {t('nav.home')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={onSignIn}
                >
                  {t('landing.signIn')}
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={onGetStarted}
                >
                  {t('landing.getStarted')} →
                </button>
              </>
            )}

            <button type="button" className="sos-btn" style={{ whiteSpace: 'nowrap' }} onClick={onOpenSos}>
              <span aria-hidden="true">🚨</span>
              <span>{t('sos.button')}</span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-drawer" role="navigation" aria-label="Mobile menu">
            <a className="btn btn--outline" href="#showcase" onClick={() => setMenuOpen(false)}>
              Weather & Mobile Preview
            </a>
            <a className="btn btn--outline" href="#features" onClick={() => setMenuOpen(false)}>
              Six Core Services
            </a>
            <a className="btn btn--outline" href="#safety" onClick={() => setMenuOpen(false)}>
              Safety & Emergency Disclaimer
            </a>
          </div>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }} tabIndex={-1}>
        <section id="showcase" className="landing-container stack-md">
          <div className="tricolor-rule" aria-hidden="true" />

          <div className="landing-hero-grid">
            {/* Left Column: Warm Greeting, Headline, CTAs + Featured Weather Card */}
            <div className="stack-md">
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <span className="hero-badge">✨ {t('landing.badge')}</span>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() =>
                    onSpeak(
                      `${greeting}. ${t('landing.headline')}. ${t('landing.subtext')}`
                    )
                  }
                >
                  🔊 {t('a11y.readAloud')}
                </button>
              </div>

              <p style={{ margin: 0, fontWeight: 800, color: 'var(--primary)' }}>{greeting}</p>
              <h1 className="hero-h1">{t('landing.headline')}</h1>
              <p className="muted" style={{ margin: 0, fontSize: '1rem' }}>
                {t('landing.subtext')}
              </p>

              <div className="row-wrap">
                {user ? (
                  <button type="button" className="btn btn--primary" onClick={onOpenDashboard}>
                    🏠 Open Enat Dashboard →
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn--primary" onClick={onGetStarted}>
                      {t('landing.getStarted')} →
                    </button>
                    <button type="button" className="btn btn--outline" onClick={onSignIn}>
                      {t('landing.signIn')}
                    </button>
                  </>
                )}
              </div>

              {/* Section 1 Weather Card Featured Inside Hero */}
              <WeatherView onSpeak={onSpeak} />
            </div>

            {/* Right Column: Enat Plus Tabbed Phone-Frame Showcase */}
            <div className="stack-md" style={{ alignItems: 'center' }}>
              <h2 className="card-title" style={{ margin: 0, textAlign: 'center' }}>
                {t('landing.showcaseTitle')}
              </h2>

              <div className="showcase-tabs" role="tablist" aria-label="Phone preview tabs">
                {SHOWCASE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === tab.id}
                    className={`showcase-tab ${showcaseTab === tab.id ? 'showcase-tab--active' : ''}`}
                    onClick={() => setShowcaseTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="phone-mockup" aria-label="Interactive Enat mobile preview">
                <div className="phone-mockup-inner">
                  <div className="phone-statusbar">
                    <span>9:41</span>
                    <div className="phone-notch" />
                    <span>5G</span>
                  </div>

                  <div style={{ padding: 14, flex: 1 }} className="stack-sm">
                    <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong style={{ fontSize: '0.95rem' }}>Enat • እናት</strong>
                        <div className="muted" style={{ fontSize: '0.76rem' }}>
                          ጤና ይስጥልኝ, Selam
                        </div>
                      </div>
                      <span className="status-pill status-pill--confirmed">✓ Active</span>
                    </div>

                    {showcaseTab === 'dashboard' && (
                      <>
                        <div className="weather-hero" style={{ padding: 12, borderRadius: 16 }}>
                          <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                            Addis Ababa • አዲስ አበባ
                          </div>
                          <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>🌤️ 21°C Mild</div>
                        </div>

                        <div className="dash-grid" style={{ gap: 8 }}>
                          <div className="card" style={{ padding: 10 }}>
                            <div>💜</div>
                            <strong style={{ fontSize: '0.82rem' }}>Psychologist</strong>
                            <div className="muted" style={{ fontSize: '0.7rem' }}>ስነ-ልቦና</div>
                          </div>
                          <div className="card" style={{ padding: 10 }}>
                            <div>⚖️</div>
                            <strong style={{ fontSize: '0.82rem' }}>Legal Help</strong>
                            <div className="muted" style={{ fontSize: '0.7rem' }}>ሕጋዊ ድጋፍ</div>
                          </div>
                          <div className="card" style={{ padding: 10 }}>
                            <div>📍</div>
                            <strong style={{ fontSize: '0.82rem' }}>Nearby GPS</strong>
                            <div className="muted" style={{ fontSize: '0.7rem' }}>አቅራቢያ</div>
                          </div>
                          <div className="card" style={{ padding: 10 }}>
                            <div>🏦</div>
                            <strong style={{ fontSize: '0.82rem' }}>Enat Loan</strong>
                            <div className="muted" style={{ fontSize: '0.7rem' }}>የእናት ብድር</div>
                          </div>
                        </div>
                      </>
                    )}

                    {showcaseTab === 'weather' && (
                      <div className="stack-sm">
                        <div className="weather-hero" style={{ padding: 14, borderRadius: 16 }}>
                          <div>📍 Addis Ababa • አዲስ አበባ</div>
                          <div style={{ fontSize: '1.9rem', fontWeight: 900 }}>☀️ 22°C</div>
                          <div style={{ fontSize: '0.8rem' }}>Feels like 21°C • Wind 9 km/h</div>
                        </div>
                        <div className="card" style={{ padding: 10 }}>
                          <strong>5-Day Forecast • የ5 ቀን ትንበያ</strong>
                          <div className="muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>
                            Today: 11° / 23°C 🌤️
                            <br />
                            Tomorrow: 12° / 22°C ⛅
                          </div>
                        </div>
                      </div>
                    )}

                    {showcaseTab === 'loan' && (
                      <div className="card stack-sm" style={{ padding: 12 }}>
                        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                          <strong>🏦 Enat Micro-Loan</strong>
                          <span className="status-pill status-pill--pending">⏳ Pending</span>
                        </div>
                        <div className="muted" style={{ fontSize: '0.8rem' }}>
                          50,000 ETB • 12 months • 12.5%
                        </div>
                        <div>
                          <div
                            className="row-wrap"
                            style={{ justifyContent: 'space-between', fontSize: '0.75rem' }}
                          >
                            <span>Stage 2 of 3</span>
                            <strong>67% Complete</strong>
                          </div>
                          <div className="progress-track" style={{ marginTop: 4 }}>
                            <div className="progress-fill" style={{ width: '67%' }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      padding: '8px 6px',
                      borderTop: '1px solid var(--border)',
                      background: 'var(--surface)',
                      fontSize: '0.68rem',
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  >
                    <span>🏠 Home</span>
                    <span>🤝 Services</span>
                    <span>📍 Nearby</span>
                    <span>🏦 Loan</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats / Trust Strip */}
        <section className="stats-strip" aria-label="Platform highlights">
          <div className="stats-grid">
            <div>
              <div className="stat-value-teal">አማርኛ & EN</div>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#d6d3d1' }}>
                Bilingual UI & Self-Hosted Ethiopic Fonts
              </p>
            </div>
            <div>
              <div className="stat-value-amber">Offline PWA</div>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#d6d3d1' }}>
                Installable & Fast on Low Bandwidth
              </p>
            </div>
            <div>
              <div className="stat-value-teal">Private</div>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#d6d3d1' }}>
                Encrypted Sessions & Consented Sharing
              </p>
            </div>
            <div>
              <div className="stat-value-amber">Voice + 48px</div>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#d6d3d1' }}>
                TalkBack, High Contrast & Voice Commands
              </p>
            </div>
          </div>
        </section>

        {/* Six Feature Cards */}
        <section id="features" className="landing-container stack-md">
          <h2 className="card-title" style={{ textAlign: 'center', fontSize: '1.45rem' }}>
            {t('landing.featuresTitle')}
          </h2>

          <div className="feature-grid-6">
            {FEATURE_CARDS.map((f) => (
              <article key={f.title} className="card stack-sm">
                <div className="dash-icon" aria-hidden="true">
                  {f.icon}
                </div>
                <h3 className="card-title" style={{ margin: 0 }}>
                  {f.title}
                </h3>
                <p className="muted" style={{ margin: 0 }}>
                  {f.desc}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer id="safety" className="site-footer">
        <div className="landing-container stack-sm" style={{ padding: 0, maxWidth: 760 }}>
          <strong style={{ color: 'var(--text-strong)' }}>{t('landing.footerTitle')}</strong>
          <p style={{ margin: 0 }}>{t('landing.footerDisclaimer')}</p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <a className="btn btn--danger btn--sm" href="tel:991">
              🚔 {t('sos.police')}
            </a>
            <a className="btn btn--primary btn--sm" href="tel:7711">
              📞 {t('sos.helpline')}
            </a>
          </div>
          <p style={{ margin: 0, fontSize: '0.78rem' }}>{t('landing.footerCopyright')}</p>
        </div>
      </footer>
    </div>
  );
}
