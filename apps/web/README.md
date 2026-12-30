# Frontend deployment

This app is a Vite and React single-page storefront. It calls the existing API gateway under /api and does not require changes to the backend services.

## Local run

1. Start the repository services and API gateway using the root project instructions.
2. From this directory, run **npm ci** and **npm run dev**.
3. The Vite development server proxies /api requests to http://localhost:4000.

## Production build

Run **npm ci** and **npm run build**. Serve the generated dist/ directory from a static host.

By default, the browser calls /api on the same origin as the storefront. Configure the static host or edge proxy to forward /api/* to the existing gateway. If the gateway must be called on another origin, set VITE_API_BASE_URL to that gateway origin at build time. See .env.example.

The public images/ directory contains the storefront hero and local fallback imagery. Product records and their available image URLs continue to come from the product service.
