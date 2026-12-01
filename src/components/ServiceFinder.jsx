import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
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
  const { t, i18n } = useTranslation();
  const lang = ['am', 'om', 'ti', 'en'].includes(i18n.language) ? i18n.language : 'am';

  const [services, setServices] = useState(SYNTHETIC_SERVICES);
  const [snippets, setSnippets] = useState([]);
  const [needFilter, setNeedFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [dataSourceLabel, setDataSourceLabel] = useState(t('services.offlineReady'));

  useEffect(() => {
    let active = true;
    async function loadDirectory() {
      if (!isSupabaseConfigured || !supabase) {
        setDataSourceLabel(t('services.offlineReady'));
        return;
      }

      try {
        const [{ data: svcData, error: svcErr }, { data: snipData }] = await Promise.all([
          supabase.from('services').select('*').order('last_verified', { ascending: false }),
          supabase.from('content_snippets').select('*').eq('lang', lang),
        ]);

        if (!active) return;

        if (!svcErr && Array.isArray(svcData) && svcData.length > 0) {
          setServices(svcData);
          setDataSourceLabel(
            navigator.onLine ? 'Live Supabase directory (SW offline-cached)' : t('services.offlineReady')
          );
        }
        if (Array.isArray(snipData)) {
          setSnippets(snipData);
        }
      } catch {
        if (active) setDataSourceLabel(t('services.offlineReady'));
      }
    }
    loadDirectory();
    return () => {
      active = false;
    };
  }, [lang, t]);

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

        {snippets.length > 0 && (
          <div className="calm-note">
            <span>
              <strong>{snippets[0].title}:</strong> {snippets[0].body}
            </span>
          </div>
        )}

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
