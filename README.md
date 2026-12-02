# EduControl Blog — Frontend (Blog Público Astro + Panel CMS React)

Sitio público estático generado con **Astro** y panel editorial administrativo construido en **React + TypeScript**, siguiendo las vistas y sistema visual de EduControl Blog.

La arquitectura detallada del frontend se encuentra en [docs/ARQUITECTURA_FRONTEND.md](./docs/ARQUITECTURA_FRONTEND.md).

## Requisitos previos

- Node.js >= 20
- API CMS ejecutándose o accesible por HTTPS (para obtener publicaciones en tiempo de build y operar el panel)
- API de Métricas accesible por HTTPS (para captura desde el beacon público)

## Instalación y ejecución local

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Crear `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Configurar `PUBLIC_CMS_API_URL`, `PUBLIC_METRICS_API_URL`, `PUBLIC_METRICS_SITE_ID` y `PUBLIC_METRICS_SITE_KEY`.

4. Iniciar servidor de desarrollo (puerto `4321`):
   ```bash
   npm run dev
   ```
   - Blog público: `http://localhost:4321/`
   - Panel CMS: `http://localhost:4321/admin`

5. Generar compilación estática:
   ```bash
   npm run build
   ```

## Despliegue en Vercel

1. Sube este repositorio de forma independiente a GitHub.
2. Importa el repositorio en Vercel como proyecto separado (`educontrol-frontend`, framework **Astro**).
3. En **Project Settings → Environment Variables**, define:
   - `PUBLIC_CMS_API_URL` (URL HTTPS de tu API CMS en Vercel)
   - `PUBLIC_METRICS_API_URL` (URL HTTPS de tu API de Métricas en Vercel)
   - `PUBLIC_METRICS_SITE_ID` (`educontrol-blog`)
   - `PUBLIC_METRICS_SITE_KEY` (clave pública de captura configurada en Métricas)
   - `PUBLIC_SITE_URL` (URL de producción de este proyecto en Vercel)
4. En **Project Settings → Git → Deploy Hooks**, crea un Deploy Hook para la rama `main` y configura esa URL en la variable `VERCEL_DEPLOY_HOOK_URL` de la **API Generadora**.
5. Configura `CORS_ORIGINS` en las APIs CMS y Métricas incluyendo el dominio de producción y preview de este frontend.
