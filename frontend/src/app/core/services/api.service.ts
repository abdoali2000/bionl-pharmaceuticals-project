import { API_BASE } from '../../api.config';
import { isPlatformServer } from '@angular/common';
import { Injectable, inject, REQUEST, PLATFORM_ID, TransferState, makeStateKey } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, throwError, tap } from 'rxjs';
import { CatalogPreviewService } from '../../features/brand/catalog-preview';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);
  private preview = inject(CatalogPreviewService);
  private readonly baseUrl = inject(API_BASE);
  private readonly request = inject(REQUEST, { optional: true });

  private readonly state = inject(TransferState);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  private readOptions(endpoint: string) {
    const session = this.request?.headers.get('cookie')?.split(';')
      .map(value => value.trim()).find(value => value.startsWith('access_token='));
    if (session && (endpoint === '/auth/me' || endpoint.startsWith('/admin/'))) {
      return { withCredentials: true, headers: { Cookie: session }, transferCache: false };
    }
    return { withCredentials: true, transferCache: false };
  }

  get<T>(
    endpoint: string,
    params?:
      | HttpParams
      | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> },
  ): Observable<T> {
    const sample = this.preview.response(endpoint);
    if (sample !== undefined) return of(sample as T);
    if (this.preview.enabled && endpoint.startsWith('/products/'))
      return throwError(() => ({ status: 404, error: { message: 'Product not found' } }));
    // Share only anonymous catalog responses across hydration. Browser and SSR
    // hosts can differ, so key by the public endpoint and query, never the origin.
    const url = this.baseUrl + endpoint;
    if (!/^\/(products(?:\/[^/?#]+)?|offers(?:\/banner)?|categories)$/.test(endpoint)) {
      return this.http.get<T>(url, { params, ...this.readOptions(endpoint), cache: 'no-store' });
    }
    const query = params instanceof HttpParams ? params : new HttpParams({ fromObject: params });
    const key = makeStateKey<T>('catalog:' + endpoint + '?' + query.toString());
    if (!this.server && this.state.hasKey(key)) {
      const data = this.state.get(key, null as T);
      this.state.remove(key);
      return of(data);
    }
    return this.http.get<T>(url, {
      params: query, credentials: 'omit', transferCache: false, cache: 'no-store', timeout: 8000,
    }).pipe(tap(data => {
      if (this.server) this.state.set(key, data);
    }));
  }

  post<T>(endpoint: string, body: any): Observable<T> {
    if (endpoint === '/orders' && body instanceof FormData) {
      const items = String(body.get('items') ?? '');
      if (items.includes('demo-'))
        return throwError(() => ({
          status: 400,
          error: {
            message: 'منتجات العرض التجريبي غير متاحة للطلب. Demo products cannot be ordered.',
          },
        }));
    }
    return this.http.post<T>(`${this.baseUrl}${endpoint}`, body, { withCredentials: true });
  }

  patch<T>(endpoint: string, body: any): Observable<T> {
    return this.http.patch<T>(`${this.baseUrl}${endpoint}`, body, { withCredentials: true });
  }

  delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}${endpoint}`, { withCredentials: true });
  }
}
