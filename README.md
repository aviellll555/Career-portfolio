# אביאל טורקולץ — פרופיל מקצועי

Hebrew RTL career landing page for Aviel Turkoltz, built as a static Vite site for GitHub Pages.

Live URL after Pages is enabled: [https://aviellll555.github.io/Career-portfolio/](https://aviellll555.github.io/Career-portfolio/)

## Local development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

The resume is served from `public/Aviel_Turkoltz_CV.pdf` and is copied to `dist/Aviel_Turkoltz_CV.pdf`.

## GitHub Pages

1. Merge to `main`.
2. In the repository settings, set **Pages → Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and deploys the site.

The current review version includes `<meta name="robots" content="noindex, nofollow">` until public indexing is approved.

Asset paths are relative (`./`), so the same build works at the domain root and under `/Career-portfolio/`.
