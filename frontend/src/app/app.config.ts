import {
  ApplicationConfig, provideBrowserGlobalErrorListeners,
  inject
} from '@angular/core';
import { provideRouter, Router, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors, HttpInterceptorFn } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeng/themes/aura';
import { AuthService } from './core/services/auth.service';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError(error => {
      const onProtectedAdminRoute =
        router.url.startsWith('/admin/') && router.url.split('?')[0] !== '/admin/login';
      const isSessionRequest =
        req.url.endsWith('/auth/me') || req.url.endsWith('/auth/login') || req.url.endsWith('/auth/logout');

      if (error?.status === 401 && onProtectedAdminRoute && !isSessionRequest) {
        authService.clearSession();
        void router.navigate(['/admin/login'], {
          queryParams: { returnUrl: router.url },
          replaceUrl: true,
        });
      }

      return throwError(() => error);
    }),
  );
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({scrollPositionRestoration:'enabled',anchorScrolling:'enabled'})),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: { darkModeSelector: '.dark-mode', cssLayer: false }
      }
    }),
  ],
};
