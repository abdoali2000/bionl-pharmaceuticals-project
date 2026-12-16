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

## Rendering and freshness

Run the SSR server in production. Static-only hosting is unsupported. Builds
do not prerender routes or require a running API. Set SSR_API_BASE at runtime
to a trusted absolute HTTP(S) API base, default http://localhost:3000/api.
Never put secrets in this URL. Example from frontend/ on PowerShell

~~~powershell
$env:SSR_API_BASE = 'http://backend:3000/api'
npm.cmd run build
npm.cmd run serve:ssr:frontend
~~~

Replace backend with a host reachable from the build and SSR environments.
Configure NG_ALLOWED_HOSTS for the actual frontend hosts. This is separate
from the backend address. Public HTML is rendered per request, including the banner on About
and Contact. Responses specify private, no-store. Preserve those headers at the
proxy. Fresh document requests fetch current data. Open tabs do not poll.
Client navigation reloads page data when the component is created. The banner
refreshes on layout creation or a full reload.

Public products, category and offer reads omit credentials, bypass HTTP caching
and time out after eight seconds. Successful responses are serialized into the
current document by endpoint and query, consumed once during hydration, then
removed. Only anonymous data belongs in that list. Other reads never transfer.
Failures can retry on the client. A failed banner disappears and product and
offer lists expose retry controls. The active catalog has no category filter.

Admin URLs serve a client shell. Before protected navigation the browser checks
/auth/me with credentials. Guests go to login with returnUrl. A protected API
401 clears session state. The backend still authorizes each protected operation.
No public startup session check is needed. Never cache private HTML or auth
responses in a shared proxy.

## Verification

Run npm.cmd ci in frontend/ on a fresh checkout. The npm scripts use the pinned
Node 24.24.0 development dependency even when the Windows host runs Node 26.
Check with node_modules\.bin\node.cmd -v on Windows. Run npm.cmd test -- --watch=false
without a NODE_OPTIONS override. Use npm.cmd start for http://localhost:4200.
Run npm.cmd run build with the API stopped, then node_modules\.bin\node.cmd verify-ssr.mjs.
This uses an isolated loopback API and the same production build for changing
catalog data, anonymous and synthetic-cookie requests and outages. No real
database or admin credentials are required. Check browser hydration separately.
