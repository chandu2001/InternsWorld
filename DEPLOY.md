# Deploying InternsWorld

## GitHub Pages
1. Push this folder to a GitHub repo on the `main` branch.
2. Ensure `.nojekyll` exists (included).
3. In GitHub: Settings → Pages → set Source to GitHub Actions.
4. The workflow `.github/workflows/pages.yml` will publish on each push to `main`.

## Netlify
- New site from Git → choose your repo.
- Build command: none
- Publish directory: `.`

## Vercel
- Import the repo → Framework preset: Other
- Output directory: `.`

## Domain and SEO
- Update `robots.txt` and `sitemap.xml` with your real domain after deploy.
