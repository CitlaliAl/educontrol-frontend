import React, { useEffect, useState } from 'react';
import { cmsAdminApi, type CmsCategory, type CmsTag } from './cmsAdminApi';

export function CategoriesView() {
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [tags, setTags] = useState<CmsTag[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CmsCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [catRes, tagRes] = await Promise.all([
        cmsAdminApi.listCategories(),
        cmsAdminApi.listTags(),
      ]);
      setCategories(catRes.items);
      setTags(tagRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar taxonomías');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setShowModal(true);
  };

  const openEdit = (cat: CmsCategory) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await cmsAdminApi.updateCategory(editing.category_id, { name, slug, description });
      } else {
        await cmsAdminApi.createCategory({
          name,
          slug: slug || undefined,
          description,
        });
      }
      setShowModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la categoría');
    }
  };

  const handleDeactivate = async (categoryId: string) => {
    if (!window.confirm('¿Desactivar esta categoría?')) return;
    try {
      await cmsAdminApi.deleteCategory(categoryId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo desactivar');
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      await cmsAdminApi.createTag(newTagName.trim());
      setNewTagName('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la etiqueta');
    }
  };

  return (
    <div>
      <div className="cms-page-header">
        <div>
          <p className="eyebrow">ORGANIZACIÓN</p>
          <h1 className="cms-page-title">Categorías</h1>
          <p className="cms-page-desc">
            Agrupa los artículos por tema para que tus lectores encuentren contenido relacionado.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          ＋ Nueva categoría
        </button>
      </div>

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

      <div className="cms-card" style={{ marginBottom: 24, overflowX: 'auto' }}>
        <table className="cms-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Slug</th>
              <th>Publicaciones</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.category_id}>
                <td style={{ fontWeight: 600, fontSize: 16 }}>{cat.name}</td>
                <td style={{ color: 'var(--ink-muted)' }}>{cat.slug}</td>
                <td style={{ color: 'var(--accent-berry)', fontWeight: 600 }}>
                  {cat.article_count ?? 0} artículos
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeactivate(cat.category_id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--ink-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      Desactivar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cms-card" style={{ marginBottom: 24 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 600 }}>Etiquetas</h2>
        <form onSubmit={handleCreateTag} style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <input
            type="text"
            className="cms-input"
            placeholder="Nueva etiqueta (ej. Accesibilidad)"
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            style={{ maxWidth: 320 }}
          />
          <button type="submit" className="btn-soft">
            ＋ Agregar etiqueta
          </button>
        </form>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {tags.map((t) => (
            <span
              key={t.tag_id}
              style={{
                background: 'var(--surface-rose-soft)',
                color: 'var(--ink-dark)',
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 13,
              }}
            >
              #{t.name}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          background: 'var(--surface-rose)',
          color: 'var(--accent-berry)',
          padding: '18px 24px',
          borderRadius: 10,
          fontSize: 14,
        }}
      >
        Consejo: usa nombres breves y descriptivos para que las categorías sean fáciles de explorar.
      </div>

      {showModal && (
        <div className="cms-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="cms-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="serif-heading" style={{ fontSize: 26, marginBottom: 14 }}>
              {editing ? 'Editar categoría' : 'Nueva categoría'}
            </h2>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Nombre
                </label>
                <input
                  type="text"
                  className="cms-input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Slug (opcional)
                </label>
                <input
                  type="text"
                  className="cms-input"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Descripción
                </label>
                <textarea
                  rows={3}
                  className="cms-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
