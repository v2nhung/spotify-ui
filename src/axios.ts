// All legacy service call sites (`services/*.ts`) import this module. It now talks to the
// Java backend instead of api.spotify.com: the base URL comes from `config.endpoints.user` and
// the bearer token is the Keycloak access token (wired in `store/store.ts` via
// `setAccessTokenProvider` / `setRefreshHandler`).
import http from './services/http';

export default http;
