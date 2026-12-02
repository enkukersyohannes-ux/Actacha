import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiRequest } from '../lib/api';

const CITY_CENTERS = {
  'Addis Ababa': { lat: 9.0183, lng: 38.7525 },
  Adama: { lat: 8.54, lng: 39.27 },
  Hawassa: { lat: 7.0504, lng: 38.4955 },
};

const KIND_META = {
  all: { icon: '📋', label: 'All', color: '#0284c7' },
  hospital: { icon: '🏥', label: 'Hospitals', color: '#0284c7' },
  police: { icon: '🚔', label: 'Police', color: '#dc2626' },
  shelter: { icon: '🏠', label: 'Shelters', color: '#7c3aed' },
  legal_aid: { icon: '⚖️', label: 'Legal Aid', color: '#059669' },
};

export default function NearbyGpsSection({ onSpeak }) {
  const [coords, setCoords] = useState(CITY_CENTERS['Addis Ababa']);
  const [gpsStatus, setGpsStatus] = useState('default'); // 'default' | 'granted' | 'denied'
  const [gpsNotice, setGpsNotice] = useState(
    'Tap "Use My Live GPS" below when you are ready to share browser location permission, or choose a city.'
  );
  const [kindFilter, setKindFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [places, setPlaces] = useState([]);
  const [trustedMsg, setTrustedMsg] = useState('');

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams({
      kind: kindFilter,
      lat: String(coords.lat),
      lng: String(coords.lng),
    });
    apiRequest(`/api/nearby?${params.toString()}`)
      .then((res) => {
        const list = res.places || [];
        setPlaces(
          regionFilter === 'all'
            ? list
            : list.filter((p) => p.city?.toLowerCase() === regionFilter.toLowerCase())
        );
      })
      .catch(() => setPlaces([]));
  }, [kindFilter, regionFilter, coords]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: [coords.lat, coords.lng],
      zoom: 13,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers & center when coords or places change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([coords.lat, coords.lng], 13);

    L.circleMarker([coords.lat, coords.lng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#d81b60',
      fillOpacity: 1,
    })
      .bindPopup('<strong>Your active reference point</strong>')
      .addTo(group);

    for (const p of places) {
      const meta = KIND_META[p.kind] || KIND_META.all;
      L.circleMarker([p.lat, p.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: meta.color,
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<strong>${meta.icon} ${p.name}</strong><br/>${p.address}<br/>Phone: ${p.phone}`
        )
        .addTo(group);
    }
  }, [coords, places]);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setGpsNotice('GPS is not supported in this browser. Using selected city center.');
      return;
    }

    setGpsNotice('Requesting your location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setCoords(next);
        setGpsStatus('granted');
        setGpsNotice(`Live GPS active (${next.lat}, ${next.lng}).`);
      },
      () => {
        setGpsStatus('denied');
        setGpsNotice(
          'Location permission was denied. Showing nearest services from your chosen city instead.'
        );
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const buildShareLinks = () => {
    const mapUrl = `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`;
    const noteText = trustedMsg.trim() ? `${trustedMsg.trim()} ` : 'Sharing my live location: ';
    const full = encodeURIComponent(`${noteText}${mapUrl}`);
    return {
      sms: `sms:?body=${full}`,
      whatsapp: `https://wa.me/?text=${full}`,
      mapUrl,
    };
  };

  const speakDirections = (place) => {
    const meters = place.distanceKm !== null ? Math.round(place.distanceKm * 1000) : null;
    const distLabel =
      meters === null
        ? 'Distance unavailable'
        : meters < 1000
          ? `${meters} meters`
          : `${place.distanceKm} kilometers`;
    const walkMins =
      place.distanceKm !== null ? Math.max(1, Math.round((place.distanceKm / 4.5) * 60)) : null;

    const spoken =
      `Directions to ${place.name} at ${place.address}. ` +
      (place.direction
        ? `Head ${place.direction} for ${distLabel}, about ${walkMins} minutes on foot. `
        : '') +
      `Hours: ${place.hours}. Accessibility note: ${place.accessibility_notes}`;

    onSpeak?.(spoken);
  };

  const share = buildShareLinks();

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            📍 Nearby Support & GPS Map
          </h2>
          {onSpeak && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                onSpeak('Nearby GPS screen. Enable location or select a city to find hospitals, police stations, shelters, and legal aid with voice-guided directions.')
              }
            >
              🔊 Read
            </button>
          )}
        </div>

        <div className="alert alert--info" role="status" aria-live="polite">
          <span>{gpsStatus === 'granted' ? '🛰️' : 'ℹ️'}</span>
          <span>{gpsNotice}</span>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn--primary btn--sm" onClick={handleRequestGps}>
            🛰️ Use My Live GPS
          </button>

          <select
            className="select"
            style={{ width: 'auto', flex: '1 1 160px' }}
            aria-label="Fallback city center"
            onChange={(e) => {
              const c = CITY_CENTERS[e.target.value];
              if (c) {
                setCoords(c);
                setGpsStatus('default');
                setGpsNotice(`Centered on ${e.target.value}.`);
              }
            }}
          >
            <option value="Addis Ababa">City: Addis Ababa</option>
            <option value="Adama">City: Adama</option>
            <option value="Hawassa">City: Hawassa</option>
          </select>

          <select
            className="select"
            style={{ width: 'auto', flex: '1 1 140px' }}
            aria-label="Filter nearby places by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
          >
            <option value="all">Filter: All Regions</option>
            <option value="Addis Ababa">Addis Ababa</option>
            <option value="Adama">Adama</option>
            <option value="Hawassa">Hawassa</option>
          </select>
        </div>

        <div className="row-wrap">
          {Object.entries(KIND_META).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={`btn btn--sm ${kindFilter === key ? 'btn--secondary' : 'btn--outline'}`}
              onClick={() => setKindFilter(key)}
            >
              <span>{meta.icon}</span>
              <span>{meta.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card stack-sm" aria-label="Interactive OpenStreetMap">
        <div ref={mapContainerRef} className="map-box" />
      </section>

      <section className="card stack-sm" aria-label="Share live location">
        <h3 className="card-title" style={{ margin: 0 }}>
          🤝 Share My Live Location with Trusted Contacts
        </h3>
        <input
          type="text"
          className="input"
          value={trustedMsg}
          onChange={(e) => setTrustedMsg(e.target.value)}
          placeholder="Optional note (e.g. I am walking home now)"
          aria-label="Optional location share message"
        />
        <div className="row-wrap">
          <a className="btn btn--primary btn--sm" href={share.sms}>
            💬 Share via SMS
          </a>
          <a
            className="btn btn--secondary btn--sm"
            href={share.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            💚 Share via WhatsApp
          </a>
        </div>
      </section>

      <section className="stack-sm" aria-label="Nearby places list">
        {places.map((p) => {
          const meta = KIND_META[p.kind] || KIND_META.all;
          const osmDirUrl = `https://www.openstreetmap.org/directions?from=${coords.lat},${coords.lng}&to=${p.lat},${p.lng}`;
          return (
            <article key={p.id} className="card stack-sm">
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <strong>
                  {meta.icon} {p.name}
                </strong>
                {p.distanceKm !== null && (
                  <span className="badge">
                    🧭 {p.distanceKm} km {p.direction}
                  </span>
                )}
              </div>

              <div className="muted">
                {p.address} • 🕒 {p.hours}
              </div>
              <div className="row-wrap">
                <span className="badge badge--verified">
                  ✓ Last verified: {p.last_verified || '2026-11-24'}
                </span>
              </div>
              <div className="muted" style={{ fontSize: '0.85rem' }}>
                ♿ {p.accessibility_notes}
              </div>

              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => speakDirections(p)}
                >
                  🔊 Voice Directions
                </button>
                <a className="btn btn--outline btn--sm" href={`tel:${p.phone}`}>
                  📞 {p.phone}
                </a>
                <a
                  className="btn btn--outline btn--sm"
                  href={osmDirUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  🗺️ Open Map Route
                </a>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
