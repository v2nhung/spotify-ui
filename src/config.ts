const getEnv = (key: string): string | undefined => {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
};

const trimTrailingSlash = (url: string) => url.replace(/\/+$/, '');

const apiGatewayUrl = trimTrailingSlash(
  getEnv('REACT_APP_API_GATEWAY_URL') ?? 'http://localhost:8082'
);

const defaultOrigin =
  typeof window !== 'undefined' ? window.location.origin : '';

export const config = {
  apiGatewayUrl,
  endpoints: {
    user: `${apiGatewayUrl}/api/users`,
    media: `${apiGatewayUrl}/api/media`,
    payment: `${apiGatewayUrl}/api/payments`,
    notification: `${apiGatewayUrl}/api/notifications`,
  },
  keycloak: {
    url: trimTrailingSlash(getEnv('REACT_APP_KEYCLOAK_URL') ?? 'http://localhost:7080'),
    realm: getEnv('REACT_APP_KEYCLOAK_REALM') ?? 'spotify',
    clientId: getEnv('REACT_APP_KEYCLOAK_CLIENT_ID') ?? 'spotify-ui',
  },
  authRedirectUri:
    getEnv('REACT_APP_AUTH_REDIRECT_URI') ?? `${defaultOrigin}/auth/callback`,
} as const;
