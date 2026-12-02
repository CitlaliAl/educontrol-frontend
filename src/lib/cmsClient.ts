import { marked } from 'marked';

export interface PublicCategory {
  category_id: string;
  name: string;
  slug: string;
  description: string;
  article_count?: number;
}

export interface PublicArticle {
  article_id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  post_type: string;
  status: string;
  author_name: string;
  featured_image_url: string | null;
  reading_time_minutes: number;
  published_at: string | null;
  categories: PublicCategory[];
  tags: Array<{ tag_id: string; name: string; slug: string }>;
}

const CMS_API_URL = (import.meta.env.PUBLIC_CMS_API_URL || 'http://localhost:8080').replace(
  /\/$/,
  ''
);

const FALLBACK_CATEGORIES: PublicCategory[] = [
  {
    category_id: 'cat_proyecto',
    name: 'Proyecto',
    slug: 'proyecto',
    description: 'Bitácora, decisiones y evolución de la plataforma EduControl.',
    article_count: 2,
  },
  {
    category_id: 'cat_diseno',
    name: 'Diseño e interfaz',
    slug: 'diseno-interfaz',
    description: 'Explora publicaciones sobre experiencia de usuario, decisiones visuales y accesibilidad.',
    article_count: 1,
  },
  {
    category_id: 'cat_aprendizajes',
    name: 'Aprendizajes',
    slug: 'aprendizajes',
    description: 'Reflexiones, prototipos y aprendizajes del equipo.',
    article_count: 1,
  },
];

const FALLBACK_ARTICLES: PublicArticle[] = [
  {
    article_id: 'art_demo_1',
    title: 'Así nació EduControl: una idea para organizar mejor la escuela',
    slug: 'asi-nacio-educontrol',
    excerpt: 'Una bitácora de decisiones, retos y aprendizajes durante el desarrollo.',
    post_type: 'bitacora',
    status: 'published',
    author_name: 'Citlali · Administradora',
    featured_image_url: null,
    reading_time_minutes: 5,
    published_at: '2026-11-30T15:00:00.000Z',
    categories: [FALLBACK_CATEGORIES[0]],
    tags: [],
    content: `## Una necesidad que se convirtió en proyecto

EduControl nació al observar tareas cotidianas de organización escolar que podían ser más claras y sencillas. La bitácora recoge las decisiones, pruebas y aprendizajes que dieron forma a la propuesta.

> “Diseñar también es escuchar a las personas que usarán la herramienta.”

En cada iteración buscamos reducir fricción, dar contexto y presentar la información de manera comprensible.`,
  },
  {
    article_id: 'art_demo_2',
    title: 'Diseñar para que aprender sea sencillo',
    slug: 'disenar-para-que-aprender-sea-sencillo',
    excerpt: 'Decisiones de interfaz, contraste y accesibilidad para comunidades educativas.',
    post_type: 'guia',
    status: 'published',
    author_name: 'Citlali · Administradora',
    featured_image_url: null,
    reading_time_minutes: 4,
    published_at: '2026-11-28T15:00:00.000Z',
    categories: [FALLBACK_CATEGORIES[1]],
    tags: [],
    content: `## Principios visuales de EduControl

Cada pantalla prioriza jerarquía clara, lectura cómoda y flujos directos para que docentes y estudiantes encuentren lo que necesitan sin distracciones.`,
  },
  {
    article_id: 'art_demo_3',
    title: 'Lo que aprendimos creando EduControl',
    slug: 'lo-que-aprendimos-creando-educontrol',
    excerpt: 'Una mirada al proceso iterativo de construir herramientas educativas.',
    post_type: 'avance',
    status: 'published',
    author_name: 'Citlali · Administradora',
    featured_image_url: null,
    reading_time_minutes: 3,
    published_at: '2026-11-25T15:00:00.000Z',
    categories: [FALLBACK_CATEGORIES[2]],
    tags: [],
    content: `## Arquitectura desacoplada y publicación estática

Separar la gestión editorial del sitio público estático permite velocidad para lectores y control total para la administración.`,
  },
];

async function safeFetchJson<T>(path: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${CMS_API_URL}${path}`, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPublicArticles(): Promise<PublicArticle[]> {
  const data = await safeFetchJson<{ items?: PublicArticle[] }>(
    '/api/v1/public/articles?per_page=100'
  );
  if (data?.items && data.items.length > 0) {
    return data.items;
  }
  return FALLBACK_ARTICLES;
}

export async function fetchPublicCategories(): Promise<PublicCategory[]> {
  const data = await safeFetchJson<{ items?: PublicCategory[] }>(
    '/api/v1/categories?per_page=100'
  );
  if (data?.items && data.items.length > 0) {
    return data.items;
  }
  return FALLBACK_CATEGORIES;
}

export function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { async: false }) as string;
}
