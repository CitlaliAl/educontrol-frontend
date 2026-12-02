import React, { useEffect, useState } from 'react';
import { cmsAdminApi } from './cmsAdminApi';

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins} min ${secs} s`;
}

export function MetricsView() {
  const [days, setDays] = useState(30);
  const [interval, setInterval] = useState<'day' | 'week' | 'month'>('day');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [summary, setSummary] = useState<{
    total_views: number;
    article_views: number;
    estimated_unique_visitors: number;
    sessions: number;
    avg_duration_ms: number;
    consulted_articles: number;
    comparison: {
      views_delta_pct: number | null;
      article_views_delta_pct: number | null;
      duration_delta_pct: number | null;
    };
  } | null>(null);

  const [pages, setPages] = useState<
    Array<{ path: string; title: string; views: number; avg_duration_ms: number }>
  >([]);
  const [sources, setSources] = useState<
    Array<{ source: string; label: string; views: number; share: number }>
  >([]);
  const [series, setSeries] = useState<Array<{ period: string; views: number }>>([]);

  const getRange = () => {
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    return { fromIso: from.toISOString(), toIso: to.toISOString() };
  };

  useEffect(() => {
    const { fromIso, toIso } = getRange();
    setLoading(true);
    setError('');
    Promise.all([
      cmsAdminApi.getMetricsSummary(fromIso, toIso),
      cmsAdminApi.getMetricsPages(fromIso, toIso),
      cmsAdminApi.getMetricsSources(fromIso, toIso),
      cmsAdminApi.getMetricsTimeseries(fromIso, toIso, interval),
    ])
      .then(([sumRes, pagRes, srcRes, tsRes]) => {
        setSummary(sumRes);
        setPages(pagRes.items);
        setSources(srcRes.items);
        setSeries(tsRes.items);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'No fue posible consultar métricas');
      })
      .finally(() => setLoading(false));
  }, [days, interval]);

  const maxViews = Math.max(1, ...series.map((s) => s.views));
  const { fromIso, toIso } = getRange();

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">ANÁLISIS DE NAVEGACIÓN</p>
          <h1 className="cms-page-title">Métricas</h1>
          <p className="cms-page-desc">
            Entiende qué contenidos visitan y cómo navegan las personas.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="cms-select"
            style={{ width: 185 }}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>Últimos 7 días</option>
            <option value={30}>Últimos 30 días</option>
            <option value={90}>Últimos 90 días</option>
          </select>

          <select
            className="cms-select"
            style={{ width: 130 }}
            value={interval}
            onChange={(e) => setInterval(e.target.value as 'day' | 'week' | 'month')}
          >
            <option value="day">Por día</option>
            <option value="week">Por semana</option>
            <option value="month">Por mes</option>
          </select>

          <button
            type="button"
            className="btn-soft"
            onClick={() => cmsAdminApi.downloadMetricsExport(fromIso, toIso, 'csv')}
          >
            Exportar CSV
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => cmsAdminApi.downloadMetricsExport(fromIso, toIso, 'json')}
          >
            JSON
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--surface-rose)',
            color: 'var(--accent-berry)',
            padding: '10px 16px',
            borderRadius: 7,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 20,
          }}
        >
          {error}
        </div>
      )}

      {!error && !loading && summary?.total_views === 0 && (
        <div
          style={{
            background: 'var(--surface-rose)',
            color: 'var(--accent-berry)',
            padding: '10px 16px',
            borderRadius: 7,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 20,
          }}
        >
          Conectado a la API de Métricas · aún no hay visitas registradas en el periodo seleccionado.
        </div>
      )}

      <div className="cms-kpi-grid">
        <div className="cms-card">
          <p className="cms-kpi-label">Visitas</p>
          <p className="cms-kpi-value">{summary ? summary.total_views.toLocaleString('es-MX') : '—'}</p>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--accent-berry)' }}>
            {summary?.comparison?.views_delta_pct !== undefined && summary?.comparison?.views_delta_pct !== null
              ? `${summary.comparison.views_delta_pct >= 0 ? '+' : ''}${summary.comparison.views_delta_pct}% vs. periodo anterior`
              : 'Sin comparación'}
          </p>
        </div>

        <div className="cms-card">
          <p className="cms-kpi-label">Vistas de artículos</p>
          <p className="cms-kpi-value">
            {summary ? summary.article_views.toLocaleString('es-MX') : '—'}
          </p>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--accent-berry)' }}>
            {summary?.comparison?.article_views_delta_pct !== undefined &&
            summary?.comparison?.article_views_delta_pct !== null
              ? `${summary.comparison.article_views_delta_pct >= 0 ? '+' : ''}${summary.comparison.article_views_delta_pct}% vs. periodo anterior`
              : 'Sin comparación'}
          </p>
        </div>

        <div className="cms-card">
          <p className="cms-kpi-label">Tiempo promedio</p>
          <p className="cms-kpi-value">{summary ? formatDuration(summary.avg_duration_ms) : '—'}</p>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--accent-berry)' }}>
            {summary ? `${summary.estimated_unique_visitors} visitantes aproximados` : '—'}
          </p>
        </div>

        <div className="cms-card">
          <p className="cms-kpi-label">Artículos consultados</p>
          <p className="cms-kpi-value">{summary ? summary.consulted_articles : '—'}</p>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--accent-berry)' }}>
            en el periodo
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: 22, marginBottom: 22 }}>
        <div className="cms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Visitas a lo largo del tiempo</h2>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-berry)' }}>
              ● Visitas
            </span>
          </div>

          {series.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>
              Sin datos de serie temporal en este rango.
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 12,
                height: 180,
                paddingTop: 12,
                overflowX: 'auto',
              }}
            >
              {series.map((point, idx) => {
                const heightPct = Math.max(8, Math.round((point.views / maxViews) * 140));
                const isLast = idx === series.length - 1;
                return (
                  <div
                    key={point.period}
                    style={{
                      flex: 1,
                      minWidth: 34,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div
                      title={`${point.period}: ${point.views} visitas`}
                      style={{
                        width: 24,
                        height: heightPct,
                        borderRadius: 4,
                        background: isLast ? 'var(--accent-berry)' : 'var(--surface-rose)',
                      }}
                    />
                    <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{point.period}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="cms-card">
          <h2 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 600 }}>Origen de visitas</h2>
          {sources.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>Sin fuentes registradas.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {sources.map((src) => (
                <div key={src.source}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 14,
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ color: 'var(--ink-muted)' }}>{src.label}</span>
                    <span style={{ fontWeight: 600 }}>{src.share}%</span>
                  </div>
                  <div
                    style={{
                      background: 'var(--surface-rose)',
                      height: 6,
                      borderRadius: 3,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        background: 'var(--accent-berry)',
                        height: '100%',
                        width: `${src.share}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="cms-card" style={{ overflowX: 'auto' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 600 }}>
          Artículos más consultados
        </h2>
        <table className="cms-table">
          <thead>
            <tr>
              <th>Artículo / Ruta</th>
              <th>Visitas</th>
              <th>Tiempo promedio</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.path}>
                <td style={{ fontWeight: 600 }}>
                  {p.title !== p.path ? p.title : p.path}{' '}
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 400, fontSize: 12 }}>
                    ({p.path})
                  </span>
                </td>
                <td style={{ color: 'var(--accent-berry)', fontWeight: 600 }}>{p.views}</td>
                <td style={{ color: 'var(--ink-muted)' }}>{formatDuration(p.avg_duration_ms)}</td>
              </tr>
            ))}
            {pages.length === 0 && (
              <tr>
                <td colSpan={3} style={{ color: 'var(--ink-muted)' }}>
                  No hay páginas registradas en el rango seleccionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
