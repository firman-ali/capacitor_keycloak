import { AuthConfig } from 'angular-oauth2-oidc';
import { Capacitor } from '@capacitor/core';

const origin = globalThis.location?.origin ?? 'http://localhost:4200';
const webRedirectUri = `${origin}/`;
const nativeRedirectUri = 'com.example.keycloaksso://auth-callback';
const redirectUri = Capacitor.isNativePlatform() ? nativeRedirectUri : webRedirectUri;

export const authCodeFlowConfig: AuthConfig = {
  issuer: 'https://iam.badungkab.dev/realms/badung-apps',
  redirectUri,
  postLogoutRedirectUri: redirectUri,
  clientId: 'capacitor-app',
  responseType: 'code',
  scope: 'openid profile email',
  requireHttps: false,
  strictDiscoveryDocumentValidation: false,
  showDebugInformation: true,
};
