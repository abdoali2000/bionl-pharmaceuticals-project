import { REQUEST, TransferState, makeStateKey } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE, PREVIEW } from './api.config';
import { ApiService } from './core/services/api.service';
import { TopBannerComponent } from './shared/components/top-banner/top-banner.component';
import { environment as production } from './environment.production';

describe('API configuration without catalog samples', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        { provide: PREVIEW, useValue: production.preview },
        { provide: API_BASE, useValue: production.apiBase },
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('hides the optional banner when the live request fails', () => {
    const fixture = TestBed.createComponent(TopBannerComponent);
    const req = TestBed.inject(HttpTestingController).expectOne('/api/offers/banner');
    expect(req.request.credentials).toBe('omit');
    req.flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.offer-marquee')).toBeNull();
  });

  it('consumes the server snapshot once and refreshes subsequent visits', () => {
    const state = TestBed.inject(TransferState);
    const key = makeStateKey<number>('catalog:/products?');
    state.set(key, 100);
    const api = TestBed.inject(ApiService);
    const values: number[] = [];
    api.get<number>('/products').subscribe(value => values.push(value));
    expect(values).toEqual([100]);
    expect(state.hasKey(key)).toBe(false);
    api.get<number>('/products').subscribe(value => values.push(value));
    const req = TestBed.inject(HttpTestingController).expectOne('/api/products');
    expect(req.request.cache).toBe('no-store');
    req.flush(200);
    expect(values).toEqual([100, 200]);
  });

  it('sends only the session cookie on protected server reads', () => {
    const base = 'http://internal.test/api';
    TestBed.overrideProvider(API_BASE, { useValue: base });
    TestBed.overrideProvider(REQUEST, {
      useValue: new Request('https://web.test', { headers: { cookie: 'other=x; access_token=test' } }),
    });
    const api = TestBed.inject(ApiService);
    const http = TestBed.inject(HttpTestingController);
    for (const path of ['/auth/me', '/admin/orders', '/products']) {
      api.get(path).subscribe();
      const req = http.expectOne(base + path);
      expect(req.request.headers.get('Cookie')).toBe(path === '/products' ? null : 'access_token=test');
      req.flush({});
    }
  });
});
