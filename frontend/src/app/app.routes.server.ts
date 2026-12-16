import { RenderMode, ServerRoute } from '@angular/ssr';

// Admin data is fetched only after browser session validation.
const headers = { 'Cache-Control': 'private, no-store' };
export const serverRoutes: ServerRoute[] = [
  { path: 'admin', renderMode: RenderMode.Client, headers },
  { path: 'admin/**', renderMode: RenderMode.Client, headers },
  // The shared offers banner can change on every public page.
  { path: '**', renderMode: RenderMode.Server, headers },
];
