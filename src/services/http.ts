import Axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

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

const http = Axios.create({ baseURL: config.apiBaseUrl });

http.interceptors.request.use((requestConfig) => {
  const token = accessTokenProvider();
  if (token) {
    requestConfig.headers.Authorization = `Bearer ${token}`;
  }
  return requestConfig;
});

let refreshPromise: Promise<string | undefined> | null = null;

http.interceptors.response.use(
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
        return http(original);
      }
    }

    return Promise.reject(error);
  }
);

export default http;
