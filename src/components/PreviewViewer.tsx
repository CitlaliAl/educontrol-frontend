import React, { useEffect, useState } from 'react';
import { marked } from 'marked';

interface PreviewResponse {
  preview_id: string;
  expires_at: string;
  article: {
    title: string;
    excerpt: string;
    content: string;
    reading_time_minutes: number;
    featured_image_url: string | null;
    status: string;
  };
}

const CMS_API_URL = (import.meta.env.PUBLIC_CMS_API_URL || 'http://localhost:8080').replace(
  /\/$/,
  ''
);

export default function PreviewViewer() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [data, setData] = useState<PreviewResponse | null>(null);

  useEffect(() => {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const token = parts[parts.length - 1];
    if (!token || token === 'index') {
      setState('error');
      return;
    }

    fetch(`${CMS_API_URL}/api/v1/previews/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Invalid');
        return res.json() as Promise<PreviewResponse>;
      })
      .then((json) => {
        setData(json);
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  if (state === 'loading') {
    return (
      <div className="container" style={{ padding: '64px 32px' }}>
        <p style={{ color: 'var(--ink-muted)' }}>Cargando vista previa privada…</p>
      </div>
    );
  }

  if (state === 'error' || !data) {
    return (
      <div className="container" style={{ padding: '64px 32px' }}>
        <div
          style={{
            background: 'var(--surface-white)',
            border: '1px solid var(--border-soft)',
            borderRadius: 14,
            padding: 32,
          }}
        >
          <p className="eyebrow">VISTA PREVIA PRIVADA</p>
          <h1 className="serif-heading" style={{ fontSize: 32, marginBottom: 12 }}>
            Enlace inválido o expirado
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            Este enlace temporal fue revocado o superó su fecha de vigencia.
          </p>
          <a href="/blog" className="btn-primary">
            Volver al blog
          </a>
        </div>
      </div>
    );
  }

  const html = marked.parse(data.article.content, { async: false }) as string;

  return (
    <div className="container">
      <div
        style={{
          marginTop: 24,
          background: 'var(--surface-rose)',
          color: 'var(--accent-berry)',
          padding: '10px 16px',
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        VISTA PREVIA PRIVADA (NO INDEXABLE) · Estado: {data.article.status} · Vigente hasta{' '}
        {new Date(data.expires_at).toLocaleString('es-MX')}
      </div>

      <section className="hero-grid">
        <div>
          <p className="eyebrow">LECTURA · {data.article.reading_time_minutes || 3} MIN</p>
          <h1 className="hero-title">{data.article.title}</h1>
          <p className="hero-subtitle">{data.article.excerpt}</p>
          <a href="/admin/publicaciones" className="btn-primary">
            Volver al panel CMS
          </a>
        </div>

        <div className="article-cover-banner">
          {data.article.featured_image_url ? (
            <img src={data.article.featured_image_url} alt={data.article.title} />
          ) : (
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 8px' }}>EDUCONTROL</p>
              <p style={{ fontSize: 28, fontWeight: 600, margin: 0 }}>{data.article.title}</p>
            </div>
          )}
        </div>
      </section>

      <article className="article-prose" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
