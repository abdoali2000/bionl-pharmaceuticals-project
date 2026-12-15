import { REQUEST } from '@angular/core';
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
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.offer-marquee')).toBeNull();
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
