import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { API_BASE } from './api.config';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

export function serverApiBase() {
  const url = new URL(process.env['SSR_API_BASE'] ?? 'http://localhost:3000/api');
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('SSR_API_BASE must be an absolute HTTP(S) API URL without credentials, query or fragment');
  }
  return url.href.replace(/\/+$/, '');
}

const serverConfig: ApplicationConfig = {
  providers: [
    { provide: API_BASE, useFactory: serverApiBase },
    provideServerRendering(withRoutes(serverRoutes))
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
