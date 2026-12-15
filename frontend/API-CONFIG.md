# Frontend API configuration

| Build | Browser configuration | API base | Catalog preview |
| --- | --- | --- | --- |
| npm start (development) | src/app/environment.ts | http://localhost:3000/api | on |
| npm run build (production) | src/app/environment.production.ts | /api | off |

Set apiBase and preview before starting or rebuilding. Browser settings are public.
For local integration set preview to false and restart ng serve. Preview supplies
sample products and offers only. Categories, authentication and contact requests
still use the configured API. Sample orders are rejected.

Production requires a same-origin reverse proxy routing /api to the backend
before the Angular handler. Alternatively set an absolute public API base and
configure credentialed CORS and compatible cookies on the backend.

## Server and prerendering

Set SSR_API_BASE to a trusted absolute HTTP(S) base including the API path
both when building static pages and when starting the SSR process. The default
is http://localhost:3000/api. Never put secrets in this URL. The runtime cannot
change already generated static HTML. Example for PowerShell from frontend/:

~~~powershell
$env:SSR_API_BASE = 'http://backend:3000/api'
npm.cmd run build
npm.cmd run serve:ssr:frontend
~~~

Replace backend with a host reachable from the build and SSR environments.
Configure NG_ALLOWED_HOSTS for the actual frontend hosts. This is separate
from the backend address. Browser HTTP requests use credentials. On SSR only
protected GETs under /admin/ and /auth/me forward the incoming access_token
cookie. Public server reads send no user cookie. Session restoration runs in
the browser. Do not cache authenticated pages in a shared proxy.

When the banner request fails the banner is hidden. A category failure clears
stale chips and shows a retry button without resetting the product query.

## Verification

Run npm.cmd ci in frontend/ on a fresh checkout. The npm scripts use the pinned
Node 24.24.0 development dependency even when the Windows host runs Node 26.
Check with node_modules\\.bin\\node.cmd -v on Windows. Run npm.cmd test -- --watch=false
without a NODE_OPTIONS override. Use npm.cmd start for http://localhost:4200.
For an offline check build with SSR_API_BASE pointing at an unavailable local
endpoint. Inspect dist/frontend/browser/products/index.html for the retry
control and absence of banner markup. Rebuild with the correct base before release.
