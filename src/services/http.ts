import Axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { config } from '../config';

type TokenProvider = () => string | undefined;
type RefreshHandler = () => Promise<string | undefined>;
type RetryableConfig = InternalAxiosRequestConfig & { __isRetry?: boolean };

let accessTokenProvider: TokenProvider = () => undefined;
let refreshHandler: RefreshHandler | undefined;

export const setAccessTokenProvider = (provider: TokenProvider) => {
  accessTokenProvider = provider;
};

export const setRefreshHandler = (handler: RefreshHandler) => {
  refreshHandler = handler;
};

let refreshPromise: Promise<string | undefined> | null = null;

// Every service client shares the same auth pipeline: attach the Keycloak access token on
// each request, and on a 401 refresh once (deduplicated) and replay the original request.
const createHttpClient = (baseURL: string): AxiosInstance => {
  const instance = Axios.create({ baseURL });

  instance.interceptors.request.use((requestConfig) => {
    const token = accessTokenProvider();
    if (token) {
      requestConfig.headers.Authorization = `Bearer ${token}`;
    }
    return requestConfig;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error?.config as RetryableConfig | undefined;

      if (error?.response?.status === 401 && original && !original.__isRetry && refreshHandler) {
        original.__isRetry = true;

        if (!refreshPromise) {
          refreshPromise = refreshHandler().finally(() => {
            refreshPromise = null;
          });
        }

        const token = await refreshPromise.catch(() => undefined);
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return instance(original);
        }
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

// Service-scoped clients, all routed through the API gateway.
export const userHttp = createHttpClient(config.endpoints.user);
export const mediaHttp = createHttpClient(config.endpoints.media);
export const paymentHttp = createHttpClient(config.endpoints.payment);
export const notificationHttp = createHttpClient(config.endpoints.notification);

// Default client kept for backward compatibility (existing `services/*.ts` imports).
const http = createHttpClient(config.endpoints.user);

export default http;
