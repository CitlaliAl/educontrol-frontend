export type PostType = 'bitacora' | 'guia' | 'avance' | 'reflexion' | 'articulo';
export type ArticleStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export interface CmsUser {
  user_id: string;
  email: string;
  name: string;
  role: 'editor' | 'publisher' | 'admin';
}

export interface CmsCategory {
  category_id: string;
  name: string;
  slug: string;
  description: string;
  article_count?: number;
}

export interface CmsTag {
  tag_id: string;
  name: string;
  slug: string;
}

export interface CmsMediaItem {
  media_id: string;
  filename: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  caption: string;
  created_at: string;
}

export interface CmsArticle {
  article_id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  post_type: PostType;
  status: ArticleStatus;
  author_name: string;
  category_ids: string[];
  tag_ids: string[];
  media_ids: string[];
  featured_image_url: string | null;
  reading_time_minutes: number;
  version: number;
  published_at: string | null;
  scheduled_for: string | null;
  last_generation_id: string | null;
  generation_status: string;
  updated_at: string;
}

export interface CmsRevision {
  revision_id: string;
  article_id: string;
  version: number;
  title: string;
  note: string;
  author_id: string;
  created_at: string;
}

export interface GenerationJob {
  generation_id: string;
  job_id: string;
  article_id: string;
  slug: string;
  status: 'queued' | 'building' | 'deploying' | 'succeeded' | 'failed';
  attempt: number;
  deployment_id: string | null;
  public_url: string | null;
  error_message: string | null;
  requested_at: string;
  finished_at: string | null;
}

const CMS_API_URL = (import.meta.env.PUBLIC_CMS_API_URL || 'http://localhost:8080').replace(
  /\/$/,
  ''
);

const TOKEN_KEY = 'educontrol_cms_token';
const USER_KEY = 'educontrol_cms_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): CmsUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CmsUser;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: CmsUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { idempotent?: boolean } = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.idempotent) {
    headers['Idempotency-Key'] = makeIdempotencyKey();
  }

  const res = await fetch(`${CMS_API_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearSession();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Error HTTP ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export const cmsAdminApi = {
  async login(email: string, password: string) {
    const res = await apiRequest<{
      access_token: string;
      user: CmsUser;
    }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveSession(res.access_token, res.user);
    return res.user;
  },

  me() {
    return apiRequest<{ user: CmsUser }>('/api/v1/auth/me');
  },

  listArticles(params: {
    status?: string;
    category_id?: string;
    post_type?: string;
    q?: string;
    per_page?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.category_id) qs.set('category_id', params.category_id);
    if (params.post_type) qs.set('post_type', params.post_type);
    if (params.q) qs.set('q', params.q);
    qs.set('per_page', String(params.per_page || 50));
    return apiRequest<{
      items: CmsArticle[];
      total: number;
      counts: Record<ArticleStatus, number>;
    }>(`/api/v1/articles?${qs.toString()}`);
  },

  getArticle(articleId: string) {
    return apiRequest<CmsArticle>(`/api/v1/articles/${encodeURIComponent(articleId)}`);
  },

  createArticle(payload: {
    title: string;
    slug?: string;
    excerpt?: string;
    content: string;
    post_type: PostType;
    category_ids: string[];
    tag_ids: string[];
    media_ids: string[];
    featured_image_url: string | null;
  }) {
    return apiRequest<CmsArticle>('/api/v1/articles', {
      method: 'POST',
      idempotent: true,
      body: JSON.stringify(payload),
    });
  },

  updateArticle(
    articleId: string,
    payload: {
      title?: string;
      slug?: string;
      excerpt?: string;
      content?: string;
      post_type?: PostType;
      category_ids?: string[];
      tag_ids?: string[];
      media_ids?: string[];
      featured_image_url?: string | null;
      expected_version: number;
    }
  ) {
    return apiRequest<CmsArticle>(`/api/v1/articles/${encodeURIComponent(articleId)}`, {
      method: 'PATCH',
      idempotent: true,
      body: JSON.stringify(payload),
    });
  },

  archiveArticle(articleId: string) {
    return apiRequest<{ article_id: string; status: string }>(
      `/api/v1/articles/${encodeURIComponent(articleId)}`,
      {
        method: 'DELETE',
        idempotent: true,
      }
    );
  },

  publishArticle(articleId: string, expectedVersion: number) {
    return apiRequest<{
      article_id: string;
      status: string;
      generation_status: string;
      generation_id: string | null;
    }>(`/api/v1/articles/${encodeURIComponent(articleId)}/publish`, {
      method: 'POST',
      idempotent: true,
      body: JSON.stringify({ expected_version: expectedVersion }),
    });
  },

  scheduleArticle(articleId: string, publishAtIso: string, expectedVersion: number) {
    return apiRequest<{ article_id: string; status: string; publish_at: string }>(
      `/api/v1/articles/${encodeURIComponent(articleId)}/schedule`,
      {
        method: 'POST',
        idempotent: true,
        body: JSON.stringify({ publish_at: publishAtIso, expected_version: expectedVersion }),
      }
    );
  },

  createPreview(articleId: string) {
    return apiRequest<{ preview_id: string; token: string; preview_url: string; expires_at: string }>(
      `/api/v1/articles/${encodeURIComponent(articleId)}/preview`,
      {
        method: 'POST',
        idempotent: true,
        body: JSON.stringify({ expires_in: 86400 }),
      }
    );
  },

  listRevisions(articleId: string) {
    return apiRequest<{ items: CmsRevision[]; total: number }>(
      `/api/v1/articles/${encodeURIComponent(articleId)}/revisions`
    );
  },

  restoreRevision(articleId: string, revisionId: string, expectedVersion: number) {
    return apiRequest<{ article: CmsArticle; version: number }>(
      `/api/v1/articles/${encodeURIComponent(articleId)}/revisions/${encodeURIComponent(
        revisionId
      )}/restore`,
      {
        method: 'POST',
        idempotent: true,
        body: JSON.stringify({ expected_version: expectedVersion }),
      }
    );
  },

  listCategories() {
    return apiRequest<{ items: CmsCategory[]; total: number }>('/api/v1/categories?per_page=100');
  },

  createCategory(payload: { name: string; slug?: string; description?: string }) {
    return apiRequest<CmsCategory>('/api/v1/categories', {
      method: 'POST',
      idempotent: true,
      body: JSON.stringify(payload),
    });
  },

  updateCategory(categoryId: string, payload: { name?: string; slug?: string; description?: string }) {
    return apiRequest<CmsCategory>(`/api/v1/categories/${encodeURIComponent(categoryId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteCategory(categoryId: string) {
    return apiRequest<{ category_id: string; active: boolean }>(
      `/api/v1/categories/${encodeURIComponent(categoryId)}`,
      { method: 'DELETE' }
    );
  },

  listTags() {
    return apiRequest<{ items: CmsTag[]; total: number }>('/api/v1/tags?per_page=100');
  },

  createTag(name: string) {
    return apiRequest<CmsTag>('/api/v1/tags', {
      method: 'POST',
      idempotent: true,
      body: JSON.stringify({ name }),
    });
  },

  listMedia(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}&per_page=50` : '?per_page=50';
    return apiRequest<{ items: CmsMediaItem[]; total: number }>(`/api/v1/media${qs}`);
  },

  uploadMedia(file: File, altText: string, caption?: string) {
    const form = new FormData();
    form.append('file', file);
    form.append('alt_text', altText);
    if (caption) form.append('caption', caption);
    return apiRequest<CmsMediaItem>('/api/v1/media', {
      method: 'POST',
      idempotent: true,
      body: form,
    });
  },

  deleteMedia(mediaId: string) {
    return apiRequest<{ deleted: boolean }>(`/api/v1/media/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
  },

  listGenerations() {
    return apiRequest<{ items: GenerationJob[] }>('/api/v1/generations?limit=10');
  },

  retryGeneration(generationId: string) {
    return apiRequest<{ generation_id: string; status: string; attempt: number }>(
      `/api/v1/generations/${encodeURIComponent(generationId)}/retry`,
      {
        method: 'POST',
        idempotent: true,
        body: JSON.stringify({ reason: 'Reintento manual desde el panel CMS' }),
      }
    );
  },

  getMetricsSummary(fromIso: string, toIso: string) {
    return apiRequest<{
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
    }>(`/api/v1/admin/metrics/summary?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`);
  },

  getMetricsPages(fromIso: string, toIso: string) {
    return apiRequest<{
      items: Array<{
        path: string;
        title: string;
        views: number;
        estimated_visitors: number;
        avg_duration_ms: number;
      }>;
    }>(`/api/v1/admin/metrics/pages?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}&limit=10`);
  },

  getMetricsSources(fromIso: string, toIso: string) {
    return apiRequest<{
      items: Array<{ source: string; label: string; views: number; share: number }>;
    }>(`/api/v1/admin/metrics/sources?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`);
  },

  getMetricsTimeseries(fromIso: string, toIso: string, interval: 'day' | 'week' | 'month') {
    return apiRequest<{
      items: Array<{ period: string; views: number; estimated_visitors: number }>;
    }>(
      `/api/v1/admin/metrics/timeseries?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(
        toIso
      )}&interval=${interval}`
    );
  },

  async downloadMetricsExport(fromIso: string, toIso: string, format: 'csv' | 'json') {
    const token = getStoredToken();
    const res = await fetch(
      `${CMS_API_URL}/api/v1/admin/metrics/export?from=${encodeURIComponent(
        fromIso
      )}&to=${encodeURIComponent(toIso)}&format=${format}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    if (!res.ok) throw new Error('No fue posible exportar el reporte de métricas');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `educontrol-metricas.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
