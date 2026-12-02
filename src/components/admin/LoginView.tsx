import React, { useState } from 'react';
import { cmsAdminApi, type CmsUser } from './cmsAdminApi';

interface LoginViewProps {
  onSuccess: (user: CmsUser) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await cmsAdminApi.login(email, password);
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-cream)', padding: '44px 48px' }}>
      <div style={{ marginBottom: 42 }}>
        <a href="/" style={{ fontSize: 26, fontWeight: 600, color: 'var(--ink-dark)' }}>
          EduControl
        </a>
        <p style={{ margin: '4px 0 0', fontSize: 13, fontWeight: 600, color: 'var(--accent-berry)' }}>
          CMS / Bitácora de proyecto
        </p>
      </div>

      <div
        style={{
          maxWidth: 560,
          margin: '0 auto',
          background: 'var(--surface-white)',
          border: '1px solid var(--border-soft)',
          borderRadius: 18,
          padding: '44px 48px',
        }}
      >
        <p className="eyebrow">ACCESO ADMINISTRADOR</p>
        <h1 className="serif-heading" style={{ fontSize: 38, marginBottom: 8 }}>
          Inicia sesión
        </h1>
        <p style={{ margin: '0 0 28px', color: 'var(--ink-muted)', fontSize: 16 }}>
          Gestiona las publicaciones de la bitácora EduControl.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label
              htmlFor="cms-email"
              style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}
            >
              Correo electrónico
            </label>
            <input
              id="cms-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@correo.com"
              className="cms-input"
              style={{ height: 48 }}
            />
          </div>

          <div>
            <label
              htmlFor="cms-password"
              style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}
            >
              Contraseña
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="cms-password"
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="cms-input"
                style={{ height: 48, paddingRight: 80 }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-berry)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {showPass ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>

          {error && (
            <div
              style={{
                background: '#fee2e2',
                color: 'var(--status-red)',
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary" style={{ height: 46 }}>
            {loading ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          style={{
            marginTop: 22,
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'var(--accent-berry)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ¿Olvidaste tu contraseña?
        </button>

        {showHelp && (
          <p style={{ marginTop: 10, fontSize: 13, color: 'var(--ink-muted)' }}>
            Solicita el restablecimiento de acceso al responsable de la plataforma o actualiza las
            variables de administrador inicial en Vercel.
          </p>
        )}

        <p style={{ marginTop: 28, fontSize: 12, color: 'var(--ink-muted)' }}>
          Acceso reservado para administración.
        </p>
      </div>
    </div>
  );
}
