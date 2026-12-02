import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

export default function PsychologistSection({ onOpenSos, onSpeak }) {
  const [providers, setProviders] = useState([]);
  const [subType, setSubType] = useState('all'); // 'all' | 'individual' | 'organization'
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  // Modal state: either confidential chat or booking/callback/message request
  const [chatProvider, setChatProvider] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  const [reqTarget, setReqTarget] = useState(null); // { provider, type }
  const [cityFilter, setCityFilter] = useState('all');
  const [preferredTime, setPreferredTime] = useState('Tomorrow Morning (09:00–12:00)');
  const [safeDay, setSafeDay] = useState('today_tomorrow');
  const [safeWindow, setSafeWindow] = useState('09:00-12:00');
  const [safeMethod, setSafeMethod] = useState('missed_call_ping');
  const [reqNote, setReqNote] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest(`/api/providers?category=psychologist&subType=${subType}&city=${cityFilter}`),
      apiRequest('/api/requests'),
    ])
      .then(([provRes, reqRes]) => {
        setProviders(provRes.providers || []);
        setRequests(
          (reqRes.requests || []).filter((r) => r.provider_category === 'psychologist')
        );
      })
      .catch(() => {
        setStatusMsg('Could not load directory right now.');
      })
      .finally(() => setLoading(false));
  }, [subType, cityFilter]);

  const openChat = async (provider) => {
    setChatProvider(provider);
    setChatInput('');
    try {
      const res = await apiRequest(`/api/chats/${provider.id}`);
      setChatMessages(res.messages || []);
    } catch {
      setChatMessages([]);
    }
  };

  const sendChat = async (e) => {
    e.preventDefault();
    if (!chatProvider || !chatInput.trim()) return;
    try {
      const res = await apiRequest(`/api/chats/${chatProvider.id}`, {
        method: 'POST',
        body: JSON.stringify({ body: chatInput.trim() }),
      });
      setChatMessages((prev) => [...prev, ...(res.messages || [])]);
      setChatInput('');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const submitRequest = async (e) => {
    e.preventDefault();
    if (!reqTarget) return;
    try {
      if (reqTarget.type === 'callback') {
        const res = await fetch('/api/safe/callbacks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            providerId: reqTarget.provider.id,
            safeDay,
            safeWindow,
            contactMethod: safeMethod,
            safeNote: reqNote.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not save safe callback.');
        setStatusMsg(
          `Anonymous safe callback saved (${data.anonRef}) for ${safeDay} ${safeWindow} via ${safeMethod}. No name was stored.`
        );
        setReqTarget(null);
        setReqNote('');
        return;
      }

      const res = await apiRequest('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          providerId: reqTarget.provider.id,
          requestType: reqTarget.type,
          preferredTime,
          note: reqNote.trim(),
        }),
      });
      if (res?.request) {
        setRequests((prev) => [res.request, ...prev]);
      }
      setStatusMsg(
        `${reqTarget.type} request saved confidentially for ${reqTarget.provider.name}.`
      );
      setReqTarget(null);
      setReqNote('');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="stack-md">
      <section className="card stack-sm" style={{ borderColor: 'var(--sos)', background: 'var(--sos-soft)' }}>
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 className="card-title" style={{ margin: 0 }}>
              💜 Psychologist & Counselling Support
            </h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Confidential private chat, appointments, and safe callbacks.
            </p>
          </div>
          {onSpeak && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                onSpeak('Psychologist connection. Choose an individual psychologist or organization, open confidential chat, book an appointment, or tap I need help now.')
              }
            >
              🔊 Read
            </button>
          )}
        </div>

        <button type="button" className="btn btn--danger" onClick={onOpenSos}>
          🆘 I need help now (24/7 Crisis Support: 7711 / 991)
        </button>
      </section>

      <section className="card row-wrap" role="tablist" aria-label="Filter psychologists">
        {[
          { id: 'all', label: 'All' },
          { id: 'individual', label: 'Individuals' },
          { id: 'organization', label: 'Organizations' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subType === tab.id}
            className={`btn btn--sm ${subType === tab.id ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setSubType(tab.id)}
          >
            {tab.label}
          </button>
        ))}
        <select
          className="select"
          style={{ width: 'auto', flex: '1 1 130px' }}
          aria-label="Filter by region"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
        >
          <option value="all">All Regions</option>
          <option value="Addis Ababa">Addis Ababa</option>
          <option value="Adama">Adama</option>
          <option value="Hawassa">Hawassa</option>
        </select>
      </section>

      {statusMsg && (
        <div className="alert alert--info" role="status" aria-live="polite">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <div className="card">Loading counsellors...</div>
      ) : (
        providers.map((p) => (
          <article key={p.id} className="card stack-sm">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '1.05rem' }}>{p.name}</strong>
              <span className="badge">
                {p.subType === 'individual' ? '👩‍⚕️ Individual' : '🏥 Organization'}
              </span>
            </div>

            <div className="row-wrap">
              <span className="badge">✨ {p.specialty}</span>
              <span className="badge">📍 {p.city}</span>
              <span className="badge">🗣️ {p.languages.join(', ').toUpperCase()}</span>
              <span className="badge">💳 {p.fees}</span>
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
                onClick={() => openChat(p)}
              >
                💬 Private Chat
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setReqTarget({ provider: p, type: 'appointment' })}
              >
                📅 Book Appointment
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setReqTarget({ provider: p, type: 'callback' })}
              >
                🔔 Request Callback
              </button>
            </div>
          </article>
        ))
      )}

      {requests.length > 0 && (
        <section className="card stack-sm">
          <h3 className="card-title">Your Recent Support Requests</h3>
          {requests.map((r) => (
            <div key={r.id} className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <span>
                <strong>{r.provider_name}</strong> ({r.request_type}) — {r.preferred_time}
              </span>
              <span className="badge">{r.status}</span>
            </div>
          ))}
        </section>
      )}

      {chatProvider && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="chat-title">
          <div className="modal-card stack-md">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <h3 id="chat-title" className="card-title" style={{ margin: 0 }}>
                🔒 Confidential Chat: {chatProvider.name}
              </h3>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setChatProvider(null)}
              >
                Close
              </button>
            </div>

            <div
              className="stack-sm"
              style={{ maxHeight: 260, overflowY: 'auto', padding: 6, background: 'var(--surface-soft)', borderRadius: 12 }}
            >
              {chatMessages.length === 0 ? (
                <p className="muted" style={{ margin: 6 }}>
                  Start a private message. Only your account can see this thread.
                </p>
              ) : (
                chatMessages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                      background: m.sender === 'user' ? 'var(--primary)' : 'var(--surface)',
                      color: m.sender === 'user' ? 'var(--primary-text)' : 'var(--text)',
                      padding: '8px 12px',
                      borderRadius: 12,
                      maxWidth: '88%',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {m.body}
                  </div>
                ))
              )}
            </div>

            <form className="row-wrap" onSubmit={sendChat}>
              <input
                type="text"
                className="input"
                style={{ flex: 1 }}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Write a private message..."
                aria-label="Private message"
              />
              <button type="submit" className="btn btn--primary btn--sm">
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {reqTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card stack-md" onSubmit={submitRequest}>
            <h3 className="card-title" style={{ margin: 0 }}>
              {reqTarget.type === 'appointment' ? 'Book Appointment' : 'Request Safe Callback'} —{' '}
              {reqTarget.provider.name}
            </h3>

            {reqTarget.type === 'callback' ? (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  Stored with an anonymous ID only (no name or account link).
                </p>
                <div>
                  <label className="field-label" htmlFor="psy-safe-day">
                    Safe Day Window
                  </label>
                  <select
                    id="psy-safe-day"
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
                  <label className="field-label" htmlFor="psy-safe-window">
                    Safe Time Window
                  </label>
                  <select
                    id="psy-safe-window"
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
                  <label className="field-label" htmlFor="psy-safe-method">
                    Safe Contact Method
                  </label>
                  <select
                    id="psy-safe-method"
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
              <div>
                <label className="field-label" htmlFor="psy-time">
                  Preferred Day & Time
                </label>
                <select
                  id="psy-time"
                  className="select"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                >
                  <option value="Today Afternoon (14:00–17:00)">Today Afternoon (14:00–17:00)</option>
                  <option value="Tomorrow Morning (09:00–12:00)">Tomorrow Morning (09:00–12:00)</option>
                  <option value="Tomorrow Evening (18:00–20:00)">Tomorrow Evening (18:00–20:00)</option>
                </select>
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="psy-note">
                Short Note (Optional)
              </label>
              <textarea
                id="psy-note"
                className="textarea"
                value={reqNote}
                onChange={(e) => setReqNote(e.target.value)}
                placeholder="Anything you'd like the counsellor to know..."
              />
            </div>

            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setReqTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                Save Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
