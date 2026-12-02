import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SYNTHETIC_SERVICES } from '../data/syntheticData';

const NEED_OPTIONS = [
  { id: 'all', icon: '📋', label: 'All' },
  { id: 'helpline', icon: '📞', label: '7711 Helpline' },
  { id: 'one_stop', icon: '🏥', label: 'One-Stop Centre' },
  { id: 'health', icon: '🩺', label: 'Health Facility' },
  { id: 'legal_aid', icon: '⚖️', label: 'Legal Aid' },
  { id: 'shelter', icon: '🏠', label: 'Safe Shelter' },
];

export default function ServiceFinder() {
  const { t } = useTranslation();

  const [services, setServices] = useState(SYNTHETIC_SERVICES);
  const [needFilter, setNeedFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [dataSourceLabel, setDataSourceLabel] = useState(t('services.offlineReady'));

  useEffect(() => {
    let active = true;
    async function loadDirectory() {
      try {
        const [provRes, nearRes] = await Promise.all([
          fetch('/api/providers'),
          fetch('/api/nearby'),
        ]);
        if (!active) return;

        const mapped = [...SYNTHETIC_SERVICES];
        if (provRes.ok) {
          const provJson = await provRes.json();
          for (const p of provJson.providers || []) {
            mapped.push({
              id: `prov-${p.id}`,
              name: p.name,
              need: p.category === 'legal' ? 'legal_aid' : 'one_stop',
              region: p.city,
              phone: p.phone,
              hours: p.fees,
              description: p.bio,
              last_verified: p.verifiedAt || '2026-11-24',
            });
          }
        }
        if (nearRes.ok) {
          const nearJson = await nearRes.json();
          for (const n of nearJson.places || []) {
            mapped.push({
              id: `near-${n.id}`,
              name: n.name,
              need:
                n.kind === 'hospital'
                  ? 'health'
                  : n.kind === 'shelter'
                    ? 'shelter'
                    : n.kind === 'legal_aid'
                      ? 'legal_aid'
                      : 'one_stop',
              region: n.city,
              phone: n.phone,
              hours: n.hours,
              description: `${n.address} — ${n.accessibility_notes}`,
              last_verified: n.last_verified || '2026-11-24',
            });
          }
        }
        setServices(mapped);
        setDataSourceLabel(
          navigator.onLine ? 'Live directory (SW offline-cached)' : t('services.offlineReady')
        );
      } catch {
        if (active) setDataSourceLabel(t('services.offlineReady'));
      }
    }
    loadDirectory();
    return () => {
      active = false;
    };
  }, [t]);

  const regions = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.region))).sort();
    return ['all', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter((svc) => {
      const matchNeed = needFilter === 'all' || svc.need === needFilter;
      const matchRegion = regionFilter === 'all' || svc.region === regionFilter;
      return matchNeed && matchRegion;
    });
  }, [services, needFilter, regionFilter]);

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            {t('services.title')}
          </h2>
          <span className="badge badge--verified">📶 {dataSourceLabel}</span>
        </div>

        <div className="stack-sm">
          <span className="field-label">{t('services.needFilter')}</span>
          <div className="row-wrap">
            {NEED_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn btn--sm ${needFilter === opt.id ? 'btn--primary' : 'btn--outline'}`}
                onClick={() => setNeedFilter(opt.id)}
              >
                <span>{opt.icon}</span>
                <span>{opt.id === 'all' ? t('services.all') : opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="region-select">
            {t('services.regionFilter')}
          </label>
          <select
            id="region-select"
            className="select"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === 'all' ? t('services.all') : r}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="stack-sm">
        {filteredServices.length === 0 ? (
          <div className="card muted">No synthetic services match those filters. Try "All".</div>
        ) : (
          filteredServices.map((svc) => (
            <article key={svc.id} className="card stack-sm">
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '1.02rem' }}>{svc.name}</strong>
                <span className="badge badge--verified">
                  ✓ {t('services.lastVerified')}: {svc.last_verified}
                </span>
              </div>

              <div className="row-wrap">
                <span className="badge">📍 {svc.region}</span>
                <span className="badge">🕒 {svc.hours}</span>
              </div>

              <p className="muted" style={{ margin: 0 }}>
                {svc.description}
              </p>

              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <a
                  href={`tel:${svc.phone}`}
                  className="btn btn--primary btn--sm"
                  style={{ textDecoration: 'none' }}
                >
                  📞 {svc.phone}
                </a>
                <span className="muted" style={{ fontSize: '0.78rem' }}>
                  Synthetic demo entry
                </span>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
