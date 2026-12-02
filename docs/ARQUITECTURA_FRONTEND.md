# Arquitectura del Frontend — EduControl Blog

El repositorio `educontrol-frontend` reúne dos experiencias integradas en un proyecto **Astro + React + TypeScript** listo para desplegarse como sitio estático en Vercel (`output: 'static'`):

1. **Blog Público Estático (Astro SSG)**  
   Generado en tiempo de compilación consumiendo `GET /api/v1/public/articles` y `GET /api/v1/categories` de la API CMS:
   - `/` — Portada editorial (`01 Inicio`): hero principal, módulo de seguimiento y últimas 3 publicaciones.
   - `/blog` — Bitácora con filtros interactivos por categoría y búsqueda (`02 Blog`).
   - `/blog/[slug]` — Vista estática de cada artículo publicado (`03 Artículo`), tiempo estimado de lectura, portada y cuerpo Markdown renderizado.
   - `/categorias` y `/categorias/[slug]` — Exploración por categoría con conteo de artículos (`04 Categoría`).
   - `/proyecto` — Página editorial sobre los principios y etapas de EduControl (`05 El proyecto`).
   - `/buscar` y `/404` — Buscador estático y página de error (`06 Búsqueda y 404`).
   - `/preview/[token]` — Vista previa privada (`noindex`) para revisar borradores mediante enlace temporal revocable.
   - **Beacon de analítica privado:** envía eventos `page_view` con `visitor_id` y `session_id` seudónimos hacia `PUBLIC_METRICS_API_URL/api/v1/events`, respetando `DNT` y `Global Privacy Control`.

2. **Panel Administrativo CMS (React SPA bajo `/admin`)**  
   - `/admin/login` — Acceso administrativo (`13 CMS Inicio de sesión`).
   - `/admin` — Resumen de indicadores, actividad reciente y **monitor de compilación/despliegue con reintento** (`07 CMS Panel`).
   - `/admin/publicaciones` — Catálogo filtrable por búsqueda, tipo, estado y categoría, con acceso rápido a vista previa y edición (`08 CMS Publicaciones`).
   - `/admin/editor` y `/admin/editor/:id` — Editor Markdown con barra de formato, programación de fecha/hora, vista previa privada, selección/carga de imagen destacada e **historial/restauración de revisiones** (`09 CMS Editor de artículo`).
   - `/admin/biblioteca` — Biblioteca multimedia con subida y reutilización de imágenes (`10 CMS Biblioteca multimedia`).
   - `/admin/metricas` — Panel de métricas conectadas vía backend CMS con rango de fechas, gráfica de visitas, origen de tráfico, artículos populares y **exportación CSV/JSON** (`11 CMS Métricas`).
   - `/admin/categorias` — Administración de categorías y etiquetas (`12 CMS Categorías`).

## Flujo de actualización estática con Vercel

Cuando una publicación se publica desde el panel o mediante publicación programada, la API CMS congela un snapshot y solicita una generación a la API Generadora. La API Generadora registra el trabajo, ejecuta su adaptador de compilación y dispara el **Deploy Hook** de Vercel del proyecto `educontrol-frontend`, reconstruyendo las páginas estáticas de Astro con el contenido actualizado.
