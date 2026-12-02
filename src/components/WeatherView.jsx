import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const WEATHER_CODE_LABELS = {
  0: { icon: '☀️', label: 'Clear sky' },
  1: { icon: '🌤️', label: 'Mainly clear' },
  2: { icon: '⛅', label: 'Partly cloudy' },
  3: { icon: '☁️', label: 'Overcast' },
  45: { icon: '🌫️', label: 'Foggy' },
  48: { icon: '🌫️', label: 'Frost fog' },
  51: { icon: '🌦️', label: 'Light drizzle' },
  61: { icon: '🌧️', label: 'Rain' },
  63: { icon: '🌧️', label: 'Moderate rain' },
  65: { icon: '🌧️', label: 'Heavy rain' },
  80: { icon: '🌦️', label: 'Rain showers' },
  95: { icon: '⛈️', label: 'Thunderstorm' },
};

function describeCode(code) {
  return WEATHER_CODE_LABELS[code] || { icon: '🌤️', label: 'Mild weather' };
}

function getGreetingKey() {
  const hr = new Date().getHours();
  if (hr < 12) return 'weather.greetingMorning';
  if (hr < 18) return 'weather.greetingAfternoon';
  return 'weather.greetingEvening';
}

const FALLBACK_WEATHER = {
  city: 'Addis Ababa',
  current: {
    temperature_2m: 21,
    apparent_temperature: 20,
    relative_humidity_2m: 52,
    wind_speed_10m: 9,
    weather_code: 1,
  },
  hourly: {
    time: Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.now() + i * 3600_000);
      return d.toISOString();
    }),
    temperature_2m: [21, 22, 23, 22, 20, 18, 17, 16, 15, 16, 18, 20],
    weather_code: [1, 1, 2, 2, 3, 2, 1, 0, 0, 1, 1, 1],
  },
  daily: {
    time: Array.from({ length: 5 }, (_, i) => {
      const d = new Date(Date.now() + i * 86400_000);
      return d.toISOString().slice(0, 10);
    }),
    weather_code: [1, 2, 61, 2, 0],
    temperature_2m_max: [23, 22, 20, 22, 24],
    temperature_2m_min: [11, 12, 11, 10, 11],
  },
};

export default function WeatherView({ isLanding = false, userName = '', onOpenAuth, onSpeak }) {
  const { t } = useTranslation();
  const [cityQuery, setCityQuery] = useState('');
  const [cityLabel, setCityLabel] = useState('Addis Ababa');
  const [weather, setWeather] = useState(FALLBACK_WEATHER);
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const fetchForecast = useCallback(async (lat, lon, label) => {
    setLoading(true);
    setStatusNote('');
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min` +
        `&timezone=auto&forecast_days=5`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('weather-failed');
      const data = await res.json();
      setWeather(data);
      setCityLabel(label);
    } catch {
      setStatusNote(t('weather.offlineNote'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    // Default immediately to Addis Ababa, and upgrade if browser location is already allowed
    fetchForecast(9.03, 38.74, 'Addis Ababa');
  }, [fetchForecast]);

  const handleUseBrowserLocation = () => {
    if (!navigator.geolocation) {
      setStatusNote('Geolocation is not supported in this browser. Use city search instead.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchForecast(
          pos.coords.latitude.toFixed(4),
          pos.coords.longitude.toFixed(4),
          'My Current Location'
        );
      },
      () => {
        setLoading(false);
        setStatusNote('Location access declined. Showing Addis Ababa — search any city below.');
      },
      { timeout: 6000 }
    );
  };

  const handleSearchCity = async (e) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) return;
    setLoading(true);
    setStatusNote('');
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`
      );
      const data = await res.json();
      const first = data?.results?.[0];
      if (!first) {
        setStatusNote(`No city matched "${q}". Try Addis Ababa, Adama, Hawassa, or Bahir Dar.`);
        setLoading(false);
        return;
      }
      const label = [first.name, first.country].filter(Boolean).join(', ');
      await fetchForecast(first.latitude, first.longitude, label);
    } catch {
      setStatusNote(t('weather.offlineNote'));
      setLoading(false);
    }
  };

  const curr = weather.current || FALLBACK_WEATHER.current;
  const currInfo = describeCode(curr.weather_code);
  const hourlyTimes = (weather.hourly?.time || []).slice(0, 12);
  const hourlyTemps = (weather.hourly?.temperature_2m || []).slice(0, 12);
  const hourlyCodes = (weather.hourly?.weather_code || []).slice(0, 12);

  const dailyTimes = (weather.daily?.time || []).slice(0, 5);
  const dailyCodes = (weather.daily?.weather_code || []).slice(0, 5);
  const dailyMax = (weather.daily?.temperature_2m_max || []).slice(0, 5);
  const dailyMin = (weather.daily?.temperature_2m_min || []).slice(0, 5);

  const greetingText = `${t(getGreetingKey())}${userName ? `, ${userName}` : ''}!`;

  return (
    <div className="stack-md">
      {isLanding && (
        <section className="hero-card stack-md" aria-labelledby="landing-greeting">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 id="landing-greeting" style={{ margin: 0, fontSize: '1.5rem' }}>
                {greetingText}
              </h2>
              <p style={{ margin: '6px 0 0', opacity: 0.95 }}>{t('weather.subtitle')}</p>
            </div>
            {onSpeak && (
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() =>
                  onSpeak(
                    `${greetingText}. ${cityLabel} current weather is ${Math.round(curr.temperature_2m)} degrees Celsius, ${currInfo.label}.`
                  )
                }
              >
                🔊 {t('a11y.readAloud')}
              </button>
            )}
          </div>

          <div className="row-wrap">
            <button type="button" className="btn btn--outline" onClick={onOpenAuth}>
              ✨ {t('weather.ctaAuth')}
            </button>
          </div>
        </section>
      )}

      <section className="weather-hero stack-sm" aria-label={t('weather.current')}>
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
              📍 {cityLabel}
            </span>
            <div style={{ fontSize: '2.6rem', fontWeight: 800, marginTop: 6 }}>
              {currInfo.icon} {Math.round(curr.temperature_2m)}°C
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>{currInfo.label}</div>
          </div>

          <div className="stack-sm" style={{ textAlign: 'right' }}>
            <span>
              {t('weather.feelsLike')}: {Math.round(curr.apparent_temperature)}°C
            </span>
            <span>
              💧 {t('weather.humidity')}: {curr.relative_humidity_2m}%
            </span>
            <span>
              💨 {t('weather.wind')}: {curr.wind_speed_10m} km/h
            </span>
          </div>
        </div>
      </section>

      <form className="card stack-sm" onSubmit={handleSearchCity}>
        <label className="field-label" htmlFor="weather-city-search">
          {t('weather.searchBtn')}
        </label>
        <div className="row-wrap">
          <input
            id="weather-city-search"
            type="search"
            className="input"
            style={{ flex: '1 1 200px' }}
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder={t('weather.searchPlaceholder')}
          />
          <button type="submit" className="btn btn--secondary" disabled={loading}>
            🔍 {t('weather.searchBtn')}
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={handleUseBrowserLocation}
            disabled={loading}
          >
            📍 {t('weather.useLocation')}
          </button>
        </div>
        {statusNote && (
          <div className="alert alert--info" role="status" aria-live="polite">
            {statusNote}
          </div>
        )}
      </form>

      <section className="card stack-sm" aria-label={t('weather.hourly')}>
        <h3 className="card-title">{t('weather.hourly')}</h3>
        <div className="hourly-strip">
          {hourlyTimes.map((iso, idx) => {
            const info = describeCode(hourlyCodes[idx]);
            const hr = new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return (
              <div key={iso} className="forecast-pill">
                <span className="muted" style={{ fontSize: '0.8rem' }}>{hr}</span>
                <span aria-hidden="true" style={{ fontSize: '1.35rem' }}>{info.icon}</span>
                <strong>{Math.round(hourlyTemps[idx])}°C</strong>
                <span className="muted" style={{ fontSize: '0.72rem' }}>{info.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card stack-sm" aria-label={t('weather.daily')}>
        <h3 className="card-title">{t('weather.daily')}</h3>
        <div className="stack-sm">
          {dailyTimes.map((dayIso, idx) => {
            const info = describeCode(dailyCodes[idx]);
            const label = new Date(`${dayIso}T12:00:00`).toLocaleDateString([], {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            return (
              <div
                key={dayIso}
                className="row-wrap"
                style={{
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'var(--surface-soft)',
                }}
              >
                <span>
                  <strong>{label}</strong> — {info.icon} {info.label}
                </span>
                <strong>
                  {Math.round(dailyMin[idx])}° / {Math.round(dailyMax[idx])}°C
                </strong>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
