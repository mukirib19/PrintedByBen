# Deployment Guide (PrintedByBen)

This application is built as a static Single Page Application (SPA) using Vite, React, and React Router. It operates entirely client-side with no Node backend required at runtime.

## Build Requirements
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

## SPA Routing
Because the app uses client-side routing (e.g., `/tools/passport-photos`), the static file server must be configured to redirect all missing routes to `index.html`.

### Netlify
A `public/_redirects` file is included in the repository. Netlify will automatically copy this to the `dist` folder during the build, which sets up the `/* /index.html 200` rewrite rule.

### Render (Static Site)
When creating the Static Site on Render:
1. Go to the "Redirects/Rewrites" tab in the dashboard for your site.
2. Add a new Rewrite rule:
   - **Source**: `/*`
   - **Destination**: `/index.html`
   - **Action**: `Rewrite`

## Environment Variables
Currently, there are no required environment variables. If any are added in the future, copy `.env.example` to `.env` locally, and inject them via the Netlify/Render dashboard for production.
