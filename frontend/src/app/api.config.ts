import { InjectionToken } from '@angular/core';
import { environment } from './environment';

export const API_BASE = new InjectionToken<string>('API base', {
  providedIn: 'root',
  factory: () => environment.apiBase.replace(/\/+$/, ''),
});

export const PREVIEW = new InjectionToken<boolean>('Catalog preview', {
  providedIn: 'root',
  factory: () => environment.preview,
});
