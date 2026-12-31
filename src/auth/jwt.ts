import type { AppUser } from '../interfaces/appUser';

interface KeycloakClaims {
  sub?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
  given_name?: string;
  exp?: number;
}

const decodeBase64Url = (input: string) => {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = (4 - (base64.length % 4)) % 4;
  return atob(base64 + '='.repeat(padding));
};

const decodeUtf8 = (binary: string) => {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
};

const decodeClaims = (token?: string | null): KeycloakClaims | null => {
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    return JSON.parse(decodeUtf8(decodeBase64Url(payload))) as KeycloakClaims;
  } catch {
    return null;
  }
};

export const getTokenExpiry = (token?: string | null): number | undefined => {
  const exp = decodeClaims(token)?.exp;
  return exp ? exp * 1000 : undefined;
};

export const decodeAppUser = (token?: string | null): AppUser | null => {
  try {
    const claims = decodeClaims(token);
    if (!claims?.sub) return null;
    if (claims.exp && claims.exp * 1000 <= Date.now()) return null;

    return {
      id: claims.sub,
      username: claims.preferred_username || claims.email || claims.sub,
      email: claims.email,
      fullName: claims.name || claims.given_name || claims.preferred_username,
    };
  } catch {
    return null;
  }
};
