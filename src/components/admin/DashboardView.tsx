import React, { useEffect, useState } from 'react';
import { cmsAdminApi, type CmsArticle, type GenerationJob } from './cmsAdminApi';

interface DashboardViewProps {
  onNavigate: (path: string) => void;
}

const STATUS_LABEL: Record<string, string> = {
  published: 'Publicada',
  draft: 'Borrador',
  scheduled: 'Programada',
  archived: 'Archivada',
};

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [counts, setCounts] = useState({ published: 0, draft: 0, scheduled: 0, archived: 0 });
  const [monthlyVisits, setMonthlyVisits] = useState<number | null>(null);
  const [generations, setGenerations] = useState<GenerationJob[]>([]);
  const [genError, setGenError] = useState('');
  const [retryingId, setRetryingId] = useState('');

  const loadData = async () => {
    try {
      const res = await cmsAdminApi.listArticles({ per_page: 10 });
      setArticles(res.items);
      setCounts(res.counts);
    } catch {
      // handled gracefully
    }

    try {
      const to = new Date();
      const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
      const summary = await cmsAdminApi.getMetricsSummary(from.toISOString(), to.toISOString());
      setMonthlyVisits(summary.total_views);
    } catch {
      setMonthlyVisits(null);
    }

    try {
      const genRes = await cmsAdminApi.listGenerations();
      setGenerations(genRes.items || []);
      setGenError('');
    } catch {
      setGenError('API Generadora aún no conectada en este entorno.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRetry = async (generationId: string) => {
    setRetryingId(generationId);
    try {
      await cmsAdminApi.retryGeneration(generationId);
      await loadData();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'No se pudo reintentar');
    } finally {
      setRetryingId('');
    }
  };

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">RESUMEN</p>
          <h1 className="cms-page-title">Panel de contenido</h1>
          <p className="cms-page-desc">
            Administra las publicaciones y revisa la actividad del blog.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => onNavigate('/admin/editor')}>
          ＋ Nueva publicación
        </button>
      </div>

      <div className="cms-kpi-grid">
        <div className="cms-card">
          <p className="cms-kpi-label">Publicadas</p>
          <p className="cms-kpi-value">{counts.published}</p>
        </div>
        <div className="cms-card">
          <p className="cms-kpi-label">Borradores</p>
          <p className="cms-kpi-value">{counts.draft}</p>
        </div>
        <div className="cms-card">
          <p className="cms-kpi-label">Programadas</p>
          <p className="cms-kpi-value">{counts.scheduled}</p>
        </div>
        <div className="cms-card">
          <p className="cms-kpi-label">Visitas este mes</p>
          <p className="cms-kpi-value">
            {monthlyVisits !== null ? monthlyVisits.toLocaleString('es-MX') : '—'}
          </p>
        </div>
      </div>

      <h2 style={{ fontSize: 21, fontWeight: 600, margin: '0 0 14px' }}>Actividad reciente</h2>
      <div className="cms-card" style={{ marginBottom: 32, overflowX: 'auto' }}>
        <table className="cms-table">
          <thead>
            <tr>
              <th>Publicación</th>
              <th>Estado</th>
              <th>Actualización</th>
            </tr>
          </thead>
          <tbody>
            {articles.slice(0, 5).map((art) => (
              <tr
                key={art.article_id}
                style={{ cursor: 'pointer' }}
                onClick={() => onNavigate(`/admin/editor/${art.article_id}`)}
              >
                <td style={{ fontWeight: 600 }}>{art.title}</td>
                <td>
                  <span className={`cms-status-badge cms-status-${art.status}`}>
                    {STATUS_LABEL[art.status] || art.status}
                  </span>
                </td>
                <td style={{ color: 'var(--ink-muted)' }}>
                  {new Date(art.updated_at).toLocaleString('es-MX', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </td>
              </tr>
            ))}
            {articles.length === 0 && (
              <tr>
                <td colSpan={3} style={{ color: 'var(--ink-muted)' }}>
                  Aún no hay publicaciones registradas. Crea tu primer artículo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2 style={{ fontSize: 21, fontWeight: 600, margin: 0 }}>
          Monitor de compilación y despliegue (Astro + Vercel)
        </h2>
        <button type="button" className="btn-outline" onClick={loadData}>
          Actualizar estado
        </button>
      </div>

      <div className="cms-card" style={{ overflowX: 'auto' }}>
        {genError ? (
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 14 }}>{genError}</p>
        ) : (
          <table className="cms-table">
            <thead>
              <tr>
                <th>Solicitud</th>
                <th>Slug</th>
                <th>Estado</th>
                <th>Intento</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {generations.map((g) => (
                <tr key={g.generation_id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{g.generation_id}</td>
                  <td>/blog/{g.slug}</td>
                  <td>
                    <span className={`cms-status-badge cms-status-${g.status}`}>{g.status}</span>
                  </td>
                  <td>#{g.attempt}</td>
                  <td>
                    {g.status === 'failed' ? (
                      <button
                        type="button"
                        className="btn-soft"
                        disabled={retryingId === g.generation_id}
                        onClick={() => handleRetry(g.generation_id)}
                      >
                        {retryingId === g.generation_id ? 'Reintentando…' : 'Reintentar'}
                      </button>
                    ) : g.public_url ? (
                      <a
                        href={g.public_url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: 'var(--accent-berry)', fontWeight: 600 }}
                      >
                        Ver sitio ↗
                      </a>
                    ) : (
                      <span style={{ color: 'var(--ink-muted)' }}>En proceso…</span>
                    )}
                  </td>
                </tr>
              ))}
              {generations.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--ink-muted)' }}>
                    Sin compilaciones registradas todavía. Publica un artículo para iniciar una.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
