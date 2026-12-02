import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

const CASE_TYPES = [
  { id: 'all', label: 'All Case Types' },
  { id: 'domestic_violence', label: 'Domestic Violence' },
  { id: 'family', label: 'Family Law' },
  { id: 'labor', label: 'Labor & Workplace' },
  { id: 'property', label: 'Property & Housing' },
];

export default function LegalHelpSection({ onSpeak }) {
  const [subType, setSubType] = useState('free_aid'); // 'free_aid' | 'private'
  const [cityFilter, setCityFilter] = useState('all');
  const [caseFilter, setCaseFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');

  const [providers, setProviders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const [consultTarget, setConsultTarget] = useState(null); // { provider, type }
  const [caseType, setCaseType] = useState('domestic_violence');
  const [preferredTime, setPreferredTime] = useState('Weekday Morning (09:00–12:00)');
  const [safeDay, setSafeDay] = useState('today_tomorrow');
  const [safeWindow, setSafeWindow] = useState('09:00-12:00');
  const [safeMethod, setSafeMethod] = useState('missed_call_ping');
  const [note, setNote] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({
      category: 'legal',
      subType,
      city: cityFilter,
      caseType: caseFilter,
      language: langFilter,
    });

    Promise.all([
      apiRequest(`/api/providers?${params.toString()}`),
      apiRequest('/api/requests'),
    ])
      .then(([provRes, reqRes]) => {
        setProviders(provRes.providers || []);
        setRequests((reqRes.requests || []).filter((r) => r.provider_category === 'legal'));
      })
      .catch(() => setStatusMsg('Could not load legal providers right now.'));
  }, [subType, cityFilter, caseFilter, langFilter]);

  const submitCaseRequest = async (e) => {
    e.preventDefault();
    if (!consultTarget) return;
    try {
      if (consultTarget.type === 'callback') {
        const res = await fetch('/api/safe/callbacks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            providerId: consultTarget.provider.id,
            safeDay,
            safeWindow,
            contactMethod: safeMethod,
            safeNote: note.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not save safe callback.');
        setStatusMsg(
          `Anonymous safe callback saved (${data.anonRef}) for ${safeDay} ${safeWindow} via ${safeMethod}. No name was stored.`
        );
        setConsultTarget(null);
        setNote('');
        return;
      }

      const res = await apiRequest('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          providerId: consultTarget.provider.id,
          requestType: consultTarget.type,
          caseType,
          preferredTime,
          note: note.trim(),
        }),
      });
      if (res?.request) {
        setRequests((prev) => [res.request, ...prev]);
      }
      setStatusMsg(`Case ${consultTarget.type} saved securely for ${consultTarget.provider.name}.`);
      setConsultTarget(null);
      setNote('');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 className="card-title" style={{ margin: 0 }}>
              ⚖️ Legal Help & Representation
            </h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Switch between Government / Free Legal Aid and Private Lawyers.
            </p>
          </div>
          {onSpeak && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                onSpeak('Legal Help. Browse free government legal aid or private lawyers, filter by city, case type, and language, and request a confidential consultation.')
              }
            >
              🔊 Read
            </button>
          )}
        </div>

        <div className="row-wrap" role="tablist" aria-label="Legal provider type">
          <button
            type="button"
            role="tab"
            aria-selected={subType === 'free_aid'}
            className={`btn btn--sm ${subType === 'free_aid' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setSubType('free_aid')}
          >
            🏛️ Government / Free Legal Aid
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subType === 'private'}
            className={`btn btn--sm ${subType === 'private' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setSubType('private')}
          >
            👩‍⚖️ Private Lawyers
          </button>
        </div>

        <div className="row-wrap">
          <select
            className="select"
            style={{ flex: '1 1 130px' }}
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="all">All Cities</option>
            <option value="Addis Ababa">Addis Ababa</option>
            <option value="Adama">Adama</option>
            <option value="Bahir Dar">Bahir Dar</option>
          </select>

          <select
            className="select"
            style={{ flex: '1 1 160px' }}
            aria-label="Filter by case type"
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
          >
            {CASE_TYPES.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ flex: '1 1 130px' }}
            aria-label="Filter by language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
          >
            <option value="all">All Languages</option>
            <option value="am">Amharic</option>
            <option value="om">Afaan Oromoo</option>
            <option value="ti">Tigrinya</option>
            <option value="en">English</option>
          </select>
        </div>
      </section>

      {statusMsg && (
        <div className="alert alert--info" role="status" aria-live="polite">
          {statusMsg}
        </div>
      )}

      {providers.length === 0 ? (
        <div className="card muted">No legal providers match these filters. Try resetting to All.</div>
      ) : (
        providers.map((p) => (
          <article key={p.id} className="card stack-sm">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '1.05rem' }}>{p.name}</strong>
              <span className="badge">
                {p.subType === 'free_aid' ? '🆓 Free Legal Aid' : '💼 Private Counsel'}
              </span>
            </div>

            <div className="row-wrap">
              <span className="badge">📍 {p.city}</span>
              <span className="badge">💳 {p.fees}</span>
              <span className="badge">🗣️ {p.languages.join(', ').toUpperCase()}</span>
              <span className="badge badge--verified">✓ Last verified: {p.verifiedAt}</span>
            </div>

            <p className="muted" style={{ margin: 0 }}>
              {p.bio}
            </p>

            <div className="row-wrap">
              <a className="btn btn--primary btn--sm" href={`tel:${p.phone}`}>
                📞 Call
              </a>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setConsultTarget({ provider: p, type: 'consultation' })}
              >
                📋 Request Consultation
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setConsultTarget({ provider: p, type: 'message' })}
              >
                ✉️ Send Message
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setConsultTarget({ provider: p, type: 'callback' })}
              >
                🔔 Request Callback
              </button>
            </div>
          </article>
        ))
      )}

      {requests.length > 0 && (
        <section className="card stack-sm">
          <h3 className="card-title">Your Saved Case Requests</h3>
          {requests.map((r) => (
            <div key={r.id} className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <span>
                <strong>{r.provider_name}</strong> — {r.case_type || 'General'} ({r.request_type})
              </span>
              <span className="badge">{r.status}</span>
            </div>
          ))}
        </section>
      )}

      {consultTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card stack-md" onSubmit={submitCaseRequest}>
            <h3 className="card-title" style={{ margin: 0 }}>
              {consultTarget.type === 'consultation'
                ? 'Request Legal Consultation'
                : consultTarget.type === 'callback'
                  ? 'Request Safe Callback (Anonymous)'
                  : 'Send Legal Message'}{' '}
              — {consultTarget.provider.name}
            </h3>

            {consultTarget.type === 'callback' ? (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  Stored with an anonymous ID only (no name or account link).
                </p>
                <div>
                  <label className="field-label" htmlFor="legal-safe-day">
                    Safe Day Window
                  </label>
                  <select
                    id="legal-safe-day"
                    className="select"
                    value={safeDay}
                    onChange={(e) => setSafeDay(e.target.value)}
                  >
                    <option value="today_tomorrow">Today / Tomorrow</option>
                    <option value="weekdays">Weekdays (Mon–Fri)</option>
                    <option value="weekend">Weekend (Sat–Sun)</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="legal-safe-window">
                    Safe Time Window
                  </label>
                  <select
                    id="legal-safe-window"
                    className="select"
                    value={safeWindow}
                    onChange={(e) => setSafeWindow(e.target.value)}
                  >
                    <option value="09:00-12:00">Morning (09:00–12:00)</option>
                    <option value="12:00-15:00">Midday (12:00–15:00)</option>
                    <option value="15:00-18:00">Afternoon (15:00–18:00)</option>
                    <option value="18:00-20:00">Evening (18:00–20:00)</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="legal-safe-method">
                    Safe Contact Method
                  </label>
                  <select
                    id="legal-safe-method"
                    className="select"
                    value={safeMethod}
                    onChange={(e) => setSafeMethod(e.target.value)}
                  >
                    <option value="missed_call_ping">🔔 Missed-call ping only</option>
                    <option value="voice_call">📞 Neutral voice check-in</option>
                    <option value="trusted_friend_code">🤝 Trusted contact code word</option>
                    <option value="ussd_alert">📱 USSD callback prompt</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="field-label" htmlFor="legal-case-type">
                    Case Type
                  </label>
                  <select
                    id="legal-case-type"
                    className="select"
                    value={caseType}
                    onChange={(e) => setCaseType(e.target.value)}
                  >
                    {CASE_TYPES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label" htmlFor="legal-time">
                    Preferred Time
                  </label>
                  <input
                    id="legal-time"
                    type="text"
                    className="input"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                  />
                </div>
              </>
            )}

            <div>
              <label className="field-label" htmlFor="legal-note">
                Confidential Summary
              </label>
              <textarea
                id="legal-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Briefly describe how we can support you..."
                required
              />
            </div>

            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setConsultTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                Submit Securely
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
