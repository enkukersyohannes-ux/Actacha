import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../lib/api';

export default function AuthScreen({ initialMode = 'login', onSuccess, onBack, onSpeak }) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'reset'
  const [regStep, setRegStep] = useState(1); // 1 -> 2 onboarding progress

  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [preferredLanguage, setPreferredLanguage] = useState(
    i18n.language === 'am' ? 'am' : 'en'
  );
  const [usesScreenReader, setUsesScreenReader] = useState(false);

  const [resetRequested, setResetRequested] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [demoCodeHint, setDemoCodeHint] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateContact = (val) => {
    const cleaned = val.trim().toLowerCase().replace(/\s+/g, '');
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) || /^\+?[0-9]{7,15}$/.test(cleaned);
  };

  const handleNextStep = () => {
    setError('');
    if (fullName.trim().length < 2) {
      setError(t('auth.errName'));
      return;
    }
    if (!validateContact(contact)) {
      setError(t('auth.errContact'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.errPassword'));
      return;
    }
    setRegStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (mode === 'register') {
      if (regStep === 1) {
        handleNextStep();
        return;
      }

      setSubmitting(true);
      try {
        const res = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            contact: contact.trim(),
            password,
            preferredLanguage,
            usesScreenReader,
          }),
        });
        onSuccess(res.user);
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'login') {
      if (!validateContact(contact)) {
        setError(t('auth.errContact'));
        return;
      }
      if (!password) {
        setError(t('auth.errPasswordRequired'));
        return;
      }

      setSubmitting(true);
      try {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ contact: contact.trim(), password }),
        });
        onSuccess(res.user);
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!validateContact(contact)) {
      setError(t('auth.errContact'));
      return;
    }

    setSubmitting(true);
    try {
      if (!resetRequested) {
        const res = await apiRequest('/api/auth/request-reset', {
          method: 'POST',
          body: JSON.stringify({ contact: contact.trim() }),
        });
        setResetRequested(true);
        setInfo(res.message);
        if (res.demoResetCode) setDemoCodeHint(res.demoResetCode);
      } else {
        if (!resetCode.trim() || newPassword.length < 8) {
          setError(t('auth.errResetFields'));
          setSubmitting(false);
          return;
        }
        const res = await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            contact: contact.trim(),
            code: resetCode.trim(),
            newPassword,
          }),
        });
        setInfo(res.message || t('auth.resetDone'));
        setMode('login');
        setResetRequested(false);
        setResetCode('');
        setNewPassword('');
        setDemoCodeHint('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = mode === 'register' ? (regStep === 1 ? 50 : 100) : 0;

  return (
    <section className="card stack-md" style={{ maxWidth: 480, margin: '0 auto', width: '100%' }} aria-labelledby="auth-heading">
      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 id="auth-heading" className="card-title" style={{ margin: 0 }}>
            {mode === 'register'
              ? t('auth.registerTitle')
              : mode === 'reset'
                ? t('auth.resetTitle')
                : t('auth.loginTitle')}
          </h2>
          <span className="muted" style={{ fontSize: '0.82rem' }}>
            Enat • እናት
          </span>
        </div>

        <div className="row-wrap">
          {onSpeak && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => onSpeak(t('auth.voiceSummary'))}
            >
              🔊 {t('a11y.readAloud')}
            </button>
          )}
          <button type="button" className="btn btn--outline btn--sm" onClick={onBack}>
            ← {t('auth.backToWeather')}
          </button>
        </div>
      </div>

      <div className="row-wrap" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`btn btn--sm ${mode === 'login' ? 'btn--primary' : 'btn--outline'}`}
          onClick={() => {
            setMode('login');
            setError('');
            setInfo('');
          }}
        >
          {t('auth.loginTab')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={`btn btn--sm ${mode === 'register' ? 'btn--primary' : 'btn--outline'}`}
          onClick={() => {
            setMode('register');
            setRegStep(1);
            setError('');
            setInfo('');
          }}
        >
          {t('auth.registerTab')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'reset'}
          className={`btn btn--sm ${mode === 'reset' ? 'btn--primary' : 'btn--outline'}`}
          onClick={() => {
            setMode('reset');
            setResetRequested(false);
            setError('');
            setInfo('');
          }}
        >
          {t('auth.resetTab')}
        </button>
      </div>

      {mode === 'register' && (
        <div className="stack-sm" aria-label="Registration progress">
          <div className="row-wrap" style={{ justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <strong>
              Step {regStep} of 2 • ደረጃ {regStep}/2
            </strong>
            <span className="muted">{progressPct}% Complete</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert--danger" role="alert" aria-live="assertive">
          <span aria-hidden="true">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div className="alert alert--info" role="status" aria-live="polite">
          <span aria-hidden="true">ℹ️</span>
          <span>
            {info}
            {demoCodeHint ? ` (Demo code: ${demoCodeHint})` : ''}
          </span>
        </div>
      )}

      <form className="stack-md" onSubmit={handleSubmit} noValidate>
        {mode === 'register' && regStep === 1 && (
          <>
            <div>
              <label className="field-label" htmlFor="auth-fullname">
                {t('auth.fullName')}
              </label>
              <input
                id="auth-fullname"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="auth-contact">
                {t('auth.contact')}
              </label>
              <input
                id="auth-contact"
                type="text"
                className="input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="e.g. +251911000000 or name@example.com"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="auth-password">
                {t('auth.password')}
              </label>
              <div className="password-row">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈 Hide' : '👁️ Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn--primary">
              Continue to Accessibility Setup →
            </button>
          </>
        )}

        {mode === 'register' && regStep === 2 && (
          <>
            <div className="alert alert--info">
              <span>♿</span>
              <span>
                <strong>Friendly Accessibility Setup • የተደራሽነት ምርጫ</strong>
                <br />
                Choose your language and whether you use a screen reader so Enat adapts to your needs right away.
              </span>
            </div>

            <div>
              <label className="field-label" htmlFor="auth-lang">
                {t('auth.preferredLang')}
              </label>
              <select
                id="auth-lang"
                className="select"
                value={preferredLanguage}
                onChange={(e) => {
                  setPreferredLanguage(e.target.value);
                  i18n.changeLanguage(e.target.value);
                }}
              >
                <option value="am">አማርኛ (Amharic)</option>
                <option value="en">English</option>
              </select>
            </div>

            <label className="checkbox-card" htmlFor="auth-screen-reader">
              <input
                id="auth-screen-reader"
                type="checkbox"
                checked={usesScreenReader}
                onChange={(e) => setUsesScreenReader(e.target.checked)}
              />
              <span>
                <strong>{t('auth.screenReaderCheckbox')}</strong>
                <br />
                <span className="muted">{t('auth.screenReaderHint')}</span>
              </span>
            </label>

            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setRegStep(1)}
              >
                ← Back
              </button>
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting ? '...' : t('auth.submitRegister')}
              </button>
            </div>
          </>
        )}

        {mode === 'login' && (
          <>
            <div>
              <label className="field-label" htmlFor="auth-contact">
                {t('auth.contact')}
              </label>
              <input
                id="auth-contact"
                type="text"
                className="input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="e.g. +251911000000 or name@example.com"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="auth-password">
                {t('auth.password')}
              </label>
              <div className="password-row">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈 Hide' : '👁️ Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? '...' : t('auth.submitLogin')}
            </button>
          </>
        )}

        {mode === 'reset' && (
          <>
            <div>
              <label className="field-label" htmlFor="auth-contact">
                {t('auth.contact')}
              </label>
              <input
                id="auth-contact"
                type="text"
                className="input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="e.g. +251911000000 or name@example.com"
                required
              />
            </div>

            {resetRequested && (
              <>
                <div>
                  <label className="field-label" htmlFor="auth-reset-code">
                    {t('auth.resetCode')}
                  </label>
                  <input
                    id="auth-reset-code"
                    type="text"
                    className="input"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    inputMode="numeric"
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="auth-new-password">
                    {t('auth.newPassword')}
                  </label>
                  <div className="password-row">
                    <input
                      id="auth-new-password"
                      type={showPassword ? 'text' : 'password'}
                      className="input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? '🙈 Hide' : '👁️ Show'}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting
                ? '...'
                : resetRequested
                  ? t('auth.submitResetConfirm')
                  : t('auth.submitResetCode')}
            </button>
          </>
        )}
      </form>
    </section>
  );
}
