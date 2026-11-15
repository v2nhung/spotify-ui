const env = process.env;

export const config = {
  apiBaseUrl: env.REACT_APP_API_BASE_URL || 'http://localhost:8082/spotify-user',
  keycloakUrl: env.REACT_APP_KEYCLOAK_URL || 'http://localhost:7080',
  keycloakRealm: env.REACT_APP_KEYCLOAK_REALM || 'spotify',
  keycloakClientId: env.REACT_APP_KEYCLOAK_CLIENT_ID || 'spotify-ui',
  authRedirectUri:
    env.REACT_APP_AUTH_REDIRECT_URI || `${window.location.origin}/auth/callback`,
} as const;
