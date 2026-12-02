import React, { useEffect, useState } from 'react';
import { cmsAdminApi, type CmsArticle, type CmsCategory } from './cmsAdminApi';

interface ArticlesListViewProps {
  onNavigate: (path: string) => void;
}

const POST_TYPE_LABELS: Record<string, string> = {
  bitacora: 'BITÁCORA',
  guia: 'GUÍA',
  avance: 'AVANCE',
  reflexion: 'REFLEXIÓN',
  articulo: 'ARTÍCULO',
};

const STATUS_LABELS: Record<string, string> = {
  published: '● Publicada',
  draft: '● Borrador',
  scheduled: '● Programada',
  archived: '● Archivada',
};

export function ArticlesListView({ onNavigate }: ArticlesListViewProps) {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [q, setQ] = useState('');
  const [postType, setPostType] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [artRes, catRes] = await Promise.all([
        cmsAdminApi.listArticles({
          q: q || undefined,
          post_type: postType || undefined,
          status: status || undefined,
          category_id: categoryId || undefined,
          per_page: 60,
        }),
        cmsAdminApi.listCategories(),
      ]);
      setArticles(artRes.items);
      setCategories(catRes.items);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error al cargar publicaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [postType, status, categoryId]);

  const catMap = new Map(categories.map((c) => [c.category_id, c.name]));

  const handlePreview = async (articleId: string) => {
    try {
      const prev = await cmsAdminApi.createPreview(articleId);
      window.open(`/preview/${prev.token}`, '_blank', 'noopener');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo crear la vista previa');
    }
  };

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">PUBLICACIONES</p>
          <h1 className="cms-page-title">Publicaciones</h1>
          <p className="cms-page-desc">Encuentra, edita y organiza los artículos del blog.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => onNavigate('/admin/editor')}>
          ＋ Crear publicación
        </button>
      </div>

      <div
        className="cms-card"
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr 1fr',
          gap: 14,
          alignItems: 'center',
          marginBottom: 24,
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <input
            type="search"
            className="cms-input"
            placeholder="⌕  Buscar por título…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>

        <select
          className="cms-select"
          value={postType}
          onChange={(e) => setPostType(e.target.value)}
        >
          <option value="">Tipo: todos</option>
          <option value="bitacora">Bitácora</option>
          <option value="guia">Guía</option>
          <option value="avance">Avance</option>
          <option value="reflexion">Reflexión</option>
          <option value="articulo">Artículo</option>
        </select>

        <select className="cms-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Estado: todos</option>
          <option value="published">Publicada</option>
          <option value="draft">Borrador</option>
          <option value="scheduled">Programada</option>
          <option value="archived">Archivada</option>
        </select>

        <select
          className="cms-select"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">Categoría: todas</option>
          {categories.map((cat) => (
            <option key={cat.category_id} value={cat.category_id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div
          style={{
            background: '#fee2e2',
            color: 'var(--status-red)',
            padding: '10px 14px',
            borderRadius: 8,
            marginBottom: 18,
            fontSize: 13,
          }}
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Cargando publicaciones…</p>
      ) : (
        <div className="article-grid">
          {articles.map((art) => {
            const typeLabel = POST_TYPE_LABELS[art.post_type] || 'ARTÍCULO';
            const firstCat = art.category_ids?.[0]
              ? catMap.get(art.category_ids[0]) || 'General'
              : 'General';

            return (
              <div
                key={art.article_id}
                style={{
                  background: 'var(--surface-white)',
                  border: '1px solid var(--border-soft)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    background: 'var(--accent-berry)',
                    color: 'var(--ink-light)',
                    height: 78,
                    padding: '0 16px',
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {art.featured_image_url ? (
                    <img
                      src={art.featured_image_url}
                      alt={art.title}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: 0.35,
                      }}
                    />
                  ) : null}
                  <span style={{ position: 'relative' }}>{typeLabel} · EDUCONTROL</span>
                </div>

                <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600 }}>{art.title}</h3>
                  <p
                    style={{
                      margin: '0 0 18px',
                      fontSize: 12,
                      color: 'var(--ink-muted)',
                      flex: 1,
                    }}
                  >
                    {art.excerpt || 'Sin extracto'}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11,
                      marginBottom: 14,
                    }}
                  >
                    <span style={{ color: 'var(--accent-berry)', fontWeight: 600 }}>
                      {typeLabel}
                    </span>
                    <span style={{ color: 'var(--ink-muted)' }}>{firstCat}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        color:
                          art.status === 'published' ? 'var(--status-green)' : 'var(--ink-muted)',
                      }}
                    >
                      {STATUS_LABELS[art.status] || art.status}
                    </span>
                  </div>

                  <div
                    style={{
                      borderTop: '1px solid var(--surface-rose)',
                      paddingTop: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handlePreview(art.article_id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--accent-berry)',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Vista previa
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/admin/editor/${art.article_id}`)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--ink-dark)',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Editar ↗
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
