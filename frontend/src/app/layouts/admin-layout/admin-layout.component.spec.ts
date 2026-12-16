import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { AuthService } from '../../core/services/auth.service';
import { ContactService } from '../../features/contact/contact.service';

describe('Admin layout unread badge', () => {
  it('avoids protected reads on login and shares one dashboard request after validation', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const contact = TestBed.inject(ContactService);
    const harness = await RouterTestingHarness.create('/admin/login?returnUrl=%2Fadmin%2Fdashboard');
    harness.detectChanges();
    http.expectNone(req => req.url.includes('/admin/') || req.url.endsWith('/auth/me'));
    vi.spyOn(auth, 'restoreSession').mockImplementation(() => {
      auth.currentAdmin.set({ id: 'test', fullName: 'Example', email: 'test@example.org' });
      return of(true);
    });
    await harness.navigateByUrl('/admin/dashboard');
    harness.detectChanges();
    http.expectOne(req => req.url.endsWith('/admin/contact-messages'))
      .flush({ data: [], meta: { unreadCount: 3 } });
    for (const path of ['/admin/products', '/admin/orders', '/categories']) {
      http.expectOne(req => req.url.endsWith(path)).flush({ data: [] });
    }
    harness.detectChanges();
    expect(contact.unreadCount()).toBe(3);
    auth.clearSession();
    await harness.navigateByUrl('/admin/login');
    harness.detectChanges();
    expect(contact.unreadCount()).toBe(0);
    http.verify();
  });
});
