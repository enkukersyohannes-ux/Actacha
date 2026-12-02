import { useTranslation } from 'react-i18next';

export default function SettingsPanel({
  user,
  prefs,
  onUpdatePrefs,
  onLogout,
  onSpeak,
}) {
  const { t, i18n } = useTranslation();

  const toggle = (key) => {
    onUpdatePrefs({ [key]: !prefs[key] });
  };

  return (
    <section className="card stack-md" aria-labelledby="settings-title">
      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <h2 id="settings-title" className="card-title" style={{ margin: 0 }}>
          ⚙️ {t('nav.settings')}
        </h2>
        <button
          type="button"
          className="btn btn--outline btn--sm"
          onClick={() =>
            onSpeak('Settings and accessibility controls. Toggle Accessibility Mode, Large Text, High Contrast, Dark Mode, or language.')
          }
        >
          🔊 {t('a11y.readAloud')}
        </button>
      </div>

      <div className="alert alert--info">
        <span>👤</span>
        <span>
          <strong>{user.fullName}</strong> ({user.contact})
        </span>
      </div>

      <div>
        <label className="field-label" htmlFor="settings-lang">
          {t('auth.preferredLang')}
        </label>
        <select
          id="settings-lang"
          className="select"
          value={prefs.preferredLanguage}
          onChange={(e) => {
            const lang = e.target.value;
            i18n.changeLanguage(lang);
            onUpdatePrefs({ preferredLanguage: lang });
          }}
        >
          <option value="am">አማርኛ (Amharic)</option>
          <option value="en">English</option>
        </select>
      </div>

      <label className="checkbox-card" htmlFor="set-a11y">
        <input
          id="set-a11y"
          type="checkbox"
          checked={prefs.accessibilityMode}
          onChange={() => toggle('accessibilityMode')}
        />
        <span>
          <strong>{t('a11y.accessibilityMode')}</strong>
          <br />
          <span className="muted">Single-column simplified layout with large labels</span>
        </span>
      </label>

      <label className="checkbox-card" htmlFor="set-large-text">
        <input
          id="set-large-text"
          type="checkbox"
          checked={prefs.largeText}
          onChange={() => toggle('largeText')}
        />
        <span>
          <strong>{t('a11y.largeText')}</strong>
        </span>
      </label>

      <label className="checkbox-card" htmlFor="set-high-contrast">
        <input
          id="set-high-contrast"
          type="checkbox"
          checked={prefs.highContrast}
          onChange={() => toggle('highContrast')}
        />
        <span>
          <strong>{t('a11y.highContrast')}</strong>
        </span>
      </label>

      <label className="checkbox-card" htmlFor="set-dark-mode">
        <input
          id="set-dark-mode"
          type="checkbox"
          checked={prefs.darkMode}
          onChange={() => toggle('darkMode')}
        />
        <span>
          <strong>{t('a11y.darkMode')}</strong>
        </span>
      </label>

      <label className="checkbox-card" htmlFor="set-haptics">
        <input
          id="set-haptics"
          type="checkbox"
          checked={prefs.haptics}
          onChange={() => toggle('haptics')}
        />
        <span>
          <strong>{t('a11y.haptics')}</strong>
        </span>
      </label>

      <button type="button" className="btn btn--danger" onClick={onLogout}>
        🚪 {t('dashboard.logout')}
      </button>
    </section>
  );
}
