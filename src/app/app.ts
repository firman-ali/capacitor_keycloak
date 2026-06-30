import { Component, computed, inject, signal } from '@angular/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { OAuthService } from 'angular-oauth2-oidc';

import { authCodeFlowConfig } from './auth.config';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly oauthService = inject(OAuthService);

  protected readonly ready = signal(false);
  protected readonly isAuthenticated = signal(false);
  protected readonly authError = signal('');
  protected readonly claims = signal<Record<string, unknown>>({});
  protected readonly userName = computed(() => {
    const claims = this.claims();

    return (
      claims['name'] ??
      claims['preferred_username'] ??
      claims['email'] ??
      'User'
    );
  });

  constructor() {
    this.oauthService.configure(authCodeFlowConfig);
    this.oauthService.setupAutomaticSilentRefresh();
    this.listenForNativeAuthCallback();

    void this.initializeAuth();
  }

  protected login(): void {
    this.oauthService.initCodeFlow();
  }

  protected logout(): void {
    this.oauthService.logOut();
  }

  protected async initializeAuth(): Promise<void> {
    this.ready.set(false);
    this.authError.set('');

    try {
      await this.oauthService.loadDiscoveryDocumentAndTryLogin();
      this.refreshSessionState();
    } catch (error) {
      console.error('Failed to initialize SSO', error);
      this.authError.set(this.getAuthErrorMessage(error));
    } finally {
      this.ready.set(true);
    }
  }

  private refreshSessionState(): void {
    const isAuthenticated = this.oauthService.hasValidAccessToken();

    this.isAuthenticated.set(isAuthenticated);
    this.claims.set(
      isAuthenticated
        ? (this.oauthService.getIdentityClaims() as Record<string, unknown>)
        : {},
    );
  }

  private getAuthErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    return 'Tidak bisa memuat konfigurasi SSO dari Keycloak.';
  }

  private listenForNativeAuthCallback(): void {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    void CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      const callbackUrl = new URL(url);

      if (callbackUrl.protocol !== 'com.example.keycloaksso:') {
        return;
      }

      history.replaceState(null, '', `/${callbackUrl.search}${callbackUrl.hash}`);
      void this.initializeAuth();
    });
  }
}
