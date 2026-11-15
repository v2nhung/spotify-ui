import { config } from '../config';

const realmBase = `${config.keycloakUrl}/realms/${config.keycloakRealm}/protocol/openid-connect`;

const SESSION_KEYS = {
  verifier: 'kc_code_verifier',
  state: 'kc_state',
  returnTo: 'kc_return_to',
  idToken: 'kc_id_token',
} as const;

const REFRESH_TOKEN_KEY = 'kc_refresh_token';

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
  token_type?: string;
}

const toBase64Url = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const randomString = (length: number) => {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = crypto.getRandomValues(new Uint8Array(length));
  let result = '';
  for (let i = 0; i < values.length; i += 1) {
    result += possible[values[i] % possible.length];
  }
  return result;
};

const sha256 = async (value: string) => {
  const data = new TextEncoder().encode(value);
  return crypto.subtle.digest('SHA-256', data);
};

const postToken = async (body: URLSearchParams): Promise<TokenResponse> => {
  const response = await fetch(`${realmBase}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Keycloak token request failed (${response.status}): ${detail}`);
  }

  return (await response.json()) as TokenResponse;
};

export const beginLogin = async (returnTo = '/profile') => {
  const verifier = randomString(64);
  const challenge = toBase64Url(await sha256(verifier));
  const state = randomString(32);

  sessionStorage.setItem(SESSION_KEYS.verifier, verifier);
  sessionStorage.setItem(SESSION_KEYS.state, state);
  sessionStorage.setItem(SESSION_KEYS.returnTo, returnTo);

  const params = new URLSearchParams({
    client_id: config.keycloakClientId,
    redirect_uri: config.authRedirectUri,
    response_type: 'code',
    scope: 'openid profile email',
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  });

  window.location.assign(`${realmBase}/auth?${params.toString()}`);
};

export const exchangeCode = async (code: string): Promise<TokenResponse> => {
  const verifier = sessionStorage.getItem(SESSION_KEYS.verifier);
  if (!verifier) {
    throw new Error('Missing PKCE code verifier');
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: config.keycloakClientId,
    redirect_uri: config.authRedirectUri,
    code,
    code_verifier: verifier,
  });

  return postToken(body);
};

export const refreshToken = async (refresh: string): Promise<TokenResponse> => {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: config.keycloakClientId,
    refresh_token: refresh,
  });

  return postToken(body);
};

export const endSession = (idTokenOverride?: string | null) => {
  const idToken = idTokenOverride || sessionStorage.getItem(SESSION_KEYS.idToken);

  const params = new URLSearchParams({
    client_id: config.keycloakClientId,
    post_logout_redirect_uri: `${window.location.origin}/login`,
  });

  if (idToken) {
    params.set('id_token_hint', idToken);
  }

  window.location.assign(`${realmBase}/logout?${params.toString()}`);
};

export const parseCallbackParams = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    code: params.get('code'),
    state: params.get('state'),
    error: params.get('error'),
    errorDescription: params.get('error_description'),
  };
};

export const validateState = (state: string | null) => {
  const expected = sessionStorage.getItem(SESSION_KEYS.state);
  return Boolean(state && expected && state === expected);
};

export const pkceSession = {
  getReturnTo: () => sessionStorage.getItem(SESSION_KEYS.returnTo) || '/profile',
  getIdToken: () => sessionStorage.getItem(SESSION_KEYS.idToken),
  saveIdToken: (idToken?: string) => {
    if (idToken) {
      sessionStorage.setItem(SESSION_KEYS.idToken, idToken);
    }
  },
  clearPkce: () => {
    sessionStorage.removeItem(SESSION_KEYS.verifier);
    sessionStorage.removeItem(SESSION_KEYS.state);
    sessionStorage.removeItem(SESSION_KEYS.returnTo);
  },
  clear: () => {
    sessionStorage.removeItem(SESSION_KEYS.verifier);
    sessionStorage.removeItem(SESSION_KEYS.state);
    sessionStorage.removeItem(SESSION_KEYS.returnTo);
    sessionStorage.removeItem(SESSION_KEYS.idToken);
  },
};

export const refreshTokenStorage = {
  get: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  save: (token?: string) => {
    if (token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, token);
    }
  },
  clear: () => localStorage.removeItem(REFRESH_TOKEN_KEY),
};
