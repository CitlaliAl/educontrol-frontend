import React, { useEffect, useState } from 'react';
import { cmsAdminApi, type CmsMediaItem } from './cmsAdminApi';

export function MediaLibraryView() {
  const [items, setItems] = useState<CmsMediaItem[]>([]);
  const [q, setQ] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const load = async (search?: string) => {
    try {
      const res = await cmsAdminApi.listMedia(search);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar biblioteca');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      await cmsAdminApi.uploadMedia(file, altText, caption);
      setShowUpload(false);
      setFile(null);
      setAltText('');
      setCaption('');
      await load(q);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (mediaId: string) => {
    if (!window.confirm('¿Eliminar esta imagen de la biblioteca?')) return;
    try {
      await cmsAdminApi.deleteMedia(mediaId);
      setItems((prev) => prev.filter((item) => item.media_id !== mediaId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  };

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">BIBLIOTECA</p>
          <h1 className="cms-page-title">Biblioteca multimedia</h1>
          <p className="cms-page-desc">Carga y reutiliza las imágenes de portada del blog.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowUpload(true)}>
          ＋ Subir archivos
        </button>
      </div>

      <form
        className="cms-card"
        style={{ display: 'flex', gap: 14, marginBottom: 24 }}
        onSubmit={(e) => {
          e.preventDefault();
          load(q);
        }}
      >
        <input
          type="search"
          className="cms-input"
          placeholder="⌕  Buscar archivos por nombre o texto alternativo…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" className="btn-soft">
          Filtrar
        </button>
      </form>

      {error && (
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
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
          gap: 20,
        }}
      >
        {items.map((item) => (
          <div key={item.media_id} className="cms-card" style={{ padding: 14 }}>
            <div
              style={{
                background: 'var(--surface-rose)',
                height: 135,
                borderRadius: 8,
                overflow: 'hidden',
                marginBottom: 12,
              }}
            >
              <img
                src={item.url}
                alt={item.alt_text}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{item.filename}</div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginBottom: 10 }}>
              {item.mime_type.replace('image/', '').toUpperCase()} ·{' '}
              {Math.round(item.size_bytes / 1024)} KB
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--accent-berry)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                onClick={() => {
                  navigator.clipboard.writeText(item.url);
                  setCopiedId(item.media_id);
                  setTimeout(() => setCopiedId(''), 1500);
                }}
              >
                {copiedId === item.media_id ? 'URL copiada' : 'Copiar URL'}
              </button>
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--status-red)',
                  cursor: 'pointer',
                }}
                onClick={() => handleDelete(item.media_id)}
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {showUpload && (
        <div className="cms-modal-backdrop" onClick={() => setShowUpload(false)}>
          <div className="cms-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="serif-heading" style={{ fontSize: 26, marginBottom: 12 }}>
              Subir imagen
            </h2>
            <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Archivo de imagen (JPG, PNG, WEBP, GIF, máx. 4 MB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Texto alternativo (obligatorio)
                </label>
                <input
                  type="text"
                  className="cms-input"
                  required
                  placeholder="Describe brevemente la imagen"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Pie de imagen (opcional)
                </label>
                <input
                  type="text"
                  className="cms-input"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={() => setShowUpload(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={uploading}>
                  {uploading ? 'Subiendo…' : 'Subir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
