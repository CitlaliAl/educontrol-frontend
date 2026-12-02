import React, { useEffect, useState } from 'react';
import '../../styles/global.css';
import './adminStyles.css';
import { ArticleEditorView } from './ArticleEditorView';
import { ArticlesListView } from './ArticlesListView';
import { CategoriesView } from './CategoriesView';
import { DashboardView } from './DashboardView';
import { LoginView } from './LoginView';
import { MediaLibraryView } from './MediaLibraryView';
import { MetricsView } from './MetricsView';
import {
  clearSession,
  cmsAdminApi,
  getStoredToken,
  getStoredUser,
  type CmsUser,
} from './cmsAdminApi';

export default function AdminApp() {
  const [route, setRoute] = useState<string>(() => window.location.pathname);
  const [user, setUser] = useState<CmsUser | null>(() => getStoredUser());
  const [checking, setChecking] = useState<boolean>(true);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const navigate = (nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setRoute(nextPath);
  };

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setChecking(false);
      return;
    }
    cmsAdminApi
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div style={{ padding: 48, color: 'var(--ink-muted)' }}>
        Verificando sesión de administración…
      </div>
    );
  }

  if (!user || route === '/admin/login') {
    return (
      <LoginView
        onSuccess={(loggedUser) => {
          setUser(loggedUser);
          navigate('/admin');
        }}
      />
    );
  }

  const normalized = route.replace(/\/+$/, '') || '/admin';
  const isPublications =
    normalized === '/admin/publicaciones' || normalized.startsWith('/admin/editor');
  const isCategories = normalized === '/admin/categorias';
  const isMedia = normalized === '/admin/biblioteca';
  const isMetrics = normalized === '/admin/metricas';
  const isDashboard = normalized === '/admin';

  let breadcrumb = 'EduControl / CMS';
  if (isMetrics) breadcrumb = 'EduControl / Métricas';
  else if (isCategories) breadcrumb = 'EduControl / CMS / Categorías';

  const editorMatch = normalized.match(/^\/admin\/editor\/([^/]+)$/);

  return (
    <div className="cms-shell">
      <aside className="cms-sidebar">
        <a href="/" className="cms-logo">
          EduControl
        </a>
        <div className="cms-menu-section">ADMINISTRACIÓN</div>
        <nav className="cms-nav" aria-label="Menú CMS">
          <button
            type="button"
            className={`cms-nav-item ${isDashboard ? 'active' : ''}`}
            onClick={() => navigate('/admin')}
          >
            Resumen
          </button>
          <button
            type="button"
            className={`cms-nav-item ${isPublications ? 'active' : ''}`}
            onClick={() => navigate('/admin/publicaciones')}
          >
            Publicaciones
          </button>
          <button
            type="button"
            className={`cms-nav-item ${isCategories ? 'active' : ''}`}
            onClick={() => navigate('/admin/categorias')}
          >
            Categorías
          </button>
          <button
            type="button"
            className={`cms-nav-item ${isMedia ? 'active' : ''}`}
            onClick={() => navigate('/admin/biblioteca')}
          >
            Biblioteca
          </button>
          <button
            type="button"
            className={`cms-nav-item ${isMetrics ? 'active' : ''}`}
            onClick={() => navigate('/admin/metricas')}
          >
            Métricas
          </button>
        </nav>

        <div className="cms-sidebar-footer">
          <div style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</div>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--ink-sidebar-muted)' }}>
            <a href="/" target="_blank" rel="noreferrer">
              Ver blog ↗
            </a>
            <button
              type="button"
              onClick={() => {
                clearSession();
                setUser(null);
                navigate('/admin/login');
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--ink-sidebar-muted)',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              Salir
            </button>
          </div>
        </div>
      </aside>

      <div className="cms-main">
        <header className="cms-topbar">
          <span style={{ color: 'var(--ink-muted)' }}>{breadcrumb}</span>
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ink-dark)',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Ayuda ●
          </button>
        </header>

        <main className="cms-content">
          {isDashboard && <DashboardView onNavigate={navigate} />}
          {normalized === '/admin/publicaciones' && <ArticlesListView onNavigate={navigate} />}
          {normalized === '/admin/editor' && <ArticleEditorView onNavigate={navigate} />}
          {editorMatch && (
            <ArticleEditorView articleId={editorMatch[1]} onNavigate={navigate} />
          )}
          {isMedia && <MediaLibraryView />}
          {isMetrics && <MetricsView />}
          {isCategories && <CategoriesView />}
        </main>
      </div>

      {showHelp && (
        <div className="cms-modal-backdrop" onClick={() => setShowHelp(false)}>
          <div className="cms-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="serif-heading" style={{ fontSize: 26, marginBottom: 10 }}>
              Guía rápida del panel EduControl
            </h2>
            <ul style={{ color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.7, paddingLeft: 18 }}>
              <li>
                <strong>Publicar:</strong> congela un snapshot y solicita la reconstrucción estática de Astro en Vercel.
              </li>
              <li>
                <strong>Programar:</strong> agenda la publicación automática en fecha y hora UTC futura.
              </li>
              <li>
                <strong>Vista previa:</strong> crea un enlace privado temporal y no indexable para revisar borradores.
              </li>
              <li>
                <strong>Historial:</strong> restaura cualquier versión anterior como una versión nueva.
              </li>
            </ul>
            <div style={{ textAlign: 'right', marginTop: 18 }}>
              <button type="button" className="btn-primary" onClick={() => setShowHelp(false)}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
