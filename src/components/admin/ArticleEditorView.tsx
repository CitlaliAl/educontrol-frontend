import React, { useEffect, useRef, useState } from 'react';
import {
  cmsAdminApi,
  type CmsCategory,
  type CmsMediaItem,
  type CmsRevision,
  type CmsTag,
  type PostType,
} from './cmsAdminApi';

interface ArticleEditorViewProps {
  articleId?: string;
  onNavigate: (path: string) => void;
}

export function ArticleEditorView({ articleId, onNavigate }: ArticleEditorViewProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState<PostType>('bitacora');
  const [status, setStatus] = useState('draft');
  const [version, setVersion] = useState(1);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [mediaIds, setMediaIds] = useState<string[]>([]);
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(null);
  const [scheduleInput, setScheduleInput] = useState('');

  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [tags, setTags] = useState<CmsTag[]>([]);
  const [mediaList, setMediaList] = useState<CmsMediaItem[]>([]);
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadMeta = async () => {
    const [catRes, tagRes, medRes] = await Promise.all([
      cmsAdminApi.listCategories(),
      cmsAdminApi.listTags(),
      cmsAdminApi.listMedia(),
    ]);
    setCategories(catRes.items);
    setTags(tagRes.items);
    setMediaList(medRes.items);
  };

  const loadArticle = async (id: string) => {
    const art = await cmsAdminApi.getArticle(id);
    setTitle(art.title);
    setSlug(art.slug);
    setExcerpt(art.excerpt || '');
    setContent(art.content || '');
    setPostType(art.post_type);
    setStatus(art.status);
    setVersion(art.version);
    setCategoryIds(art.category_ids || []);
    setTagIds(art.tag_ids || []);
    setMediaIds(art.media_ids || []);
    setFeaturedImageUrl(art.featured_image_url);
    if (art.scheduled_for) {
      setScheduleInput(new Date(art.scheduled_for).toISOString().slice(0, 16));
    }
    const revRes = await cmsAdminApi.listRevisions(id);
    setRevisions(revRes.items);
  };

  useEffect(() => {
    loadMeta().catch(() => undefined);
    if (articleId) {
      loadArticle(articleId).catch((err) => {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el artículo');
      });
    }
  }, [articleId]);

  const insertFormat = (before: string, after = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || 'texto';
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
  };

  const saveChanges = async (): Promise<{ id: string; ver: number } | null> => {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      if (!articleId) {
        const created = await cmsAdminApi.createArticle({
          title,
          slug: slug || undefined,
          excerpt: excerpt || undefined,
          content,
          post_type: postType,
          category_ids: categoryIds,
          tag_ids: tagIds,
          media_ids: mediaIds,
          featured_image_url: featuredImageUrl,
        });
        setNotice('Borrador guardado correctamente.');
        onNavigate(`/admin/editor/${created.article_id}`);
        return { id: created.article_id, ver: created.version };
      } else {
        const updated = await cmsAdminApi.updateArticle(articleId, {
          title,
          slug: slug || undefined,
          excerpt,
          content,
          post_type: postType,
          category_ids: categoryIds,
          tag_ids: tagIds,
          media_ids: mediaIds,
          featured_image_url: featuredImageUrl,
          expected_version: version,
        });
        setVersion(updated.version);
        setStatus(updated.status);
        const revRes = await cmsAdminApi.listRevisions(articleId);
        setRevisions(revRes.items);
        setNotice(`Cambios guardados (versión ${updated.version}).`);
        return { id: articleId, ver: updated.version };
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    const saved = await saveChanges();
    if (!saved) return;
    setSaving(true);
    setError('');
    try {
      const res = await cmsAdminApi.publishArticle(saved.id, saved.ver);
      setStatus(res.status);
      setNotice(
        res.generation_id
          ? `Publicado y generación solicitada (${res.generation_id}).`
          : `Publicado (estado de generación: ${res.generation_status}).`
      );
      await loadArticle(saved.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar');
    } finally {
      setSaving(false);
    }
  };

  const handleSchedule = async () => {
    if (!scheduleInput) {
      setError('Selecciona fecha y hora futura para programar.');
      return;
    }
    const saved = await saveChanges();
    if (!saved) return;
    setSaving(true);
    setError('');
    try {
      const isoUtc = new Date(scheduleInput).toISOString();
      const res = await cmsAdminApi.scheduleArticle(saved.id, isoUtc, saved.ver);
      setStatus(res.status);
      setNotice(`Publicación programada para ${new Date(res.publish_at).toLocaleString('es-MX')}.`);
      await loadArticle(saved.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al programar publicación');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async () => {
    const saved = await saveChanges();
    if (!saved) return;
    try {
      const prev = await cmsAdminApi.createPreview(saved.id);
      window.open(`/preview/${prev.token}`, '_blank', 'noopener');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar vista previa');
    }
  };

  const handleRestore = async (revisionId: string) => {
    if (!articleId) return;
    setSaving(true);
    setError('');
    try {
      await cmsAdminApi.restoreRevision(articleId, revisionId, version);
      await loadArticle(articleId);
      setShowRevisions(false);
      setNotice('Revisión restaurada como una nueva versión.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restaurar la revisión');
    } finally {
      setSaving(false);
    }
  };

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt = window.prompt('Texto alternativo (alt_text) para accesibilidad:', file.name);
    if (!alt) return;
    try {
      const uploaded = await cmsAdminApi.uploadMedia(file, alt);
      setMediaList((prev) => [uploaded, ...prev]);
      setMediaIds((prev) => Array.from(new Set([...prev, uploaded.media_id])));
      setFeaturedImageUrl(uploaded.url);
      setNotice('Imagen subida y asignada como portada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    }
  };

  const handleArchive = async () => {
    if (!articleId || !window.confirm('¿Archivar esta publicación?')) return;
    try {
      await cmsAdminApi.archiveArticle(articleId);
      onNavigate('/admin/publicaciones');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo archivar');
    }
  };

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">EDITOR</p>
          <h1 className="cms-page-title">
            {articleId ? 'Editar publicación' : 'Crear publicación'}
          </h1>
          <p className="cms-page-desc">Redacta, agrega una imagen y elige cuándo publicar.</p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {articleId && (
            <button type="button" className="btn-outline" onClick={() => setShowRevisions(true)}>
              Historial ({revisions.length})
            </button>
          )}
          <button type="button" className="btn-soft" onClick={handlePreview} disabled={saving}>
            Vista previa
          </button>
        </div>
      </div>

      {notice && (
        <div
          style={{
            background: '#e7f5ee',
            color: 'var(--status-green)',
            padding: '10px 16px',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          style={{
            background: '#fee2e2',
            color: 'var(--status-red)',
            padding: '10px 16px',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: 22, alignItems: 'start' }}>
        <div className="cms-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Título de la publicación
            </label>
            <input
              type="text"
              className="cms-input"
              placeholder="Escribe un título claro y descriptivo"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Enlace permanente
            </label>
            <input
              type="text"
              className="cms-input"
              placeholder="mi-nueva-publicacion"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              Ruta pública: /blog/{slug || 'mi-nueva-publicacion'}
            </span>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Resumen / Extracto
            </label>
            <input
              type="text"
              className="cms-input"
              placeholder="Breve resumen visible en tarjetas del blog"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Contenido
            </label>
            <div
              style={{
                border: '1px solid #e4d5de',
                borderRadius: 7,
                overflow: 'hidden',
                background: 'var(--surface-white)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: '8px 14px',
                  borderBottom: '1px solid var(--border-soft)',
                  background: '#fdfafc',
                }}
              >
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('**', '**')}>
                  B
                </button>
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('*', '*')}>
                  I
                </button>
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('\n## ')}>
                  H2
                </button>
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('\n- ')}>
                  • Lista
                </button>
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('[', '](https://)')}>
                  ↗ Enlace
                </button>
                <button type="button" className="btn-outline" style={{ padding: '4px 10px' }} onClick={() => insertFormat('\n> “', '”')}>
                  “ Cita
                </button>
              </div>
              <textarea
                ref={textareaRef}
                rows={13}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Empieza a escribir aquí…"
                style={{
                  width: '100%',
                  border: 'none',
                  padding: 14,
                  fontSize: 15,
                  lineHeight: 1.6,
                  resize: 'vertical',
                  outline: 'none',
                }}
              />
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--ink-muted)' }}>
              Puedes dar formato Markdown al texto y agregar citas o enlaces.
            </p>
          </div>
        </div>

        <div className="cms-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Publicación</h2>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>v{version}</span>
          </div>

          <div
            style={{
              background: 'var(--surface-rose)',
              borderRadius: 7,
              padding: '10px 14px',
              fontSize: 14,
              fontWeight: 600,
              color: status === 'published' ? 'var(--status-green)' : 'var(--accent-berry)',
            }}
          >
            Estado: {status}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Tipo de publicación
            </label>
            <select
              className="cms-select"
              value={postType}
              onChange={(e) => setPostType(e.target.value as PostType)}
            >
              <option value="bitacora">Bitácora de proyecto</option>
              <option value="guia">Guía</option>
              <option value="avance">Avance</option>
              <option value="reflexion">Reflexión</option>
              <option value="articulo">Artículo</option>
            </select>
            <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
              Opciones: Bitácora · Guía · Avance · Reflexión · Artículo
            </span>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Fecha y hora de publicación (programada)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="datetime-local"
                className="cms-input"
                value={scheduleInput}
                onChange={(e) => setScheduleInput(e.target.value)}
              />
              <button type="button" className="btn-outline" onClick={handleSchedule} disabled={saving}>
                Programar
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Categoría
            </label>
            <select
              className="cms-select"
              value={categoryIds[0] || ''}
              onChange={(e) => setCategoryIds(e.target.value ? [e.target.value] : [])}
            >
              <option value="">Seleccionar categoría</option>
              {categories.map((cat) => (
                <option key={cat.category_id} value={cat.category_id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Etiquetas
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tags.map((t) => {
                const selected = tagIds.includes(t.tag_id);
                return (
                  <button
                    key={t.tag_id}
                    type="button"
                    className={selected ? 'btn-soft' : 'btn-outline'}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() =>
                      setTagIds((prev) =>
                        selected ? prev.filter((id) => id !== t.tag_id) : [...prev, t.tag_id]
                      )
                    }
                  >
                    #{t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
              Imagen destacada
            </label>
            {featuredImageUrl && (
              <img
                src={featuredImageUrl}
                alt="Portada seleccionada"
                style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }}
              />
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleDirectUpload}
              />
              <button
                type="button"
                className="btn-soft"
                style={{ flex: 1 }}
                onClick={() => fileInputRef.current?.click()}
              >
                ＋ Subir imagen
              </button>
              <button type="button" className="btn-outline" onClick={() => setShowMediaModal(true)}>
                Biblioteca
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button
              type="button"
              className="btn-soft"
              style={{ flex: 1 }}
              disabled={saving}
              onClick={saveChanges}
            >
              Guardar borrador
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: 1 }}
              disabled={saving}
              onClick={handlePublish}
            >
              Publicar
            </button>
          </div>

          {articleId && status !== 'archived' && (
            <button
              type="button"
              onClick={handleArchive}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--status-red)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                marginTop: 6,
                textAlign: 'left',
              }}
            >
              Archivar publicación
            </button>
          )}
        </div>
      </div>

      {showRevisions && (
        <div className="cms-modal-backdrop" onClick={() => setShowRevisions(false)}>
          <div className="cms-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="serif-heading" style={{ fontSize: 26, marginBottom: 8 }}>
              Historial de revisiones
            </h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: 14, marginTop: 0 }}>
              Restaurar una revisión crea una versión nueva sin sobrescribir el historial.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {revisions.map((rev) => (
                <div
                  key={rev.revision_id}
                  style={{
                    border: '1px solid var(--border-soft)',
                    borderRadius: 8,
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      v{rev.version} · {rev.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {rev.note || 'Edición'} · {new Date(rev.created_at).toLocaleString('es-MX')}
                    </div>
                  </div>
                  {rev.version !== version && (
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={() => handleRestore(rev.revision_id)}
                    >
                      Restaurar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showMediaModal && (
        <div className="cms-modal-backdrop" onClick={() => setShowMediaModal(false)}>
          <div className="cms-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="serif-heading" style={{ fontSize: 26, marginBottom: 14 }}>
              Elegir imagen de biblioteca
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
              {mediaList.map((m) => (
                <button
                  key={m.media_id}
                  type="button"
                  className="cms-card"
                  style={{ cursor: 'pointer', padding: 10, textAlign: 'left' }}
                  onClick={() => {
                    setFeaturedImageUrl(m.url);
                    setMediaIds((prev) => Array.from(new Set([...prev, m.media_id])));
                    setShowMediaModal(false);
                  }}
                >
                  <img
                    src={m.url}
                    alt={m.alt_text}
                    style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6 }}>{m.filename}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
