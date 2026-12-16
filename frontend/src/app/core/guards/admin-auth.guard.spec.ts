import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { adminAuthGuard } from './admin-auth.guard';
import { AuthService } from '../services/auth.service';

describe('Admin navigation', () => {
  it('validates a session before entry and handles expiration on the next navigation', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const url = '/admin/orders';
    const navigate = () => TestBed.runInInjectionContext(() =>
      firstValueFrom(adminAuthGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot) as Observable<unknown>));
    http.expectNone(req => req.url.endsWith('/auth/me'));
    const valid = navigate();
    const session = http.expectOne(req => req.url.endsWith('/auth/me'));
    expect(session.request.withCredentials).toBe(true);
    expect(session.request.transferCache).toBe(false);
    session.flush({ success: true, data: { id: 'fixture' } });
    expect(await valid).toBe(true);
    const expired = navigate();
    http.expectOne(req => req.url.endsWith('/auth/me')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(String(await expired)).toBe(router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: url } }).toString());
    expect(auth.currentAdmin()).toBeNull();
    http.verify();
  });
});
