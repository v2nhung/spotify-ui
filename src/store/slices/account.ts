import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { decodeAppUser } from '../../auth/jwt';
import {
  endSession,
  exchangeCode,
  pkceSession,
  refreshToken,
  refreshTokenStorage,
} from '../../auth/keycloak';
import type { TokenResponse } from '../../auth/keycloak';
import type { AppUser } from '../../interfaces/appUser';

interface AccountState {
  user?: AppUser;
  token?: string;
  requesting: boolean;
  initialized: boolean;
}

const initialState: AccountState = {
  user: undefined,
  token: undefined,
  requesting: true,
  initialized: false,
};

const persist = (tokens: TokenResponse) => {
  refreshTokenStorage.save(tokens.refresh_token);
  pkceSession.saveIdToken(tokens.id_token);
};

export const initializeAuth = createAsyncThunk<{ user?: AppUser; token?: string }>(
  'account/initializeAuth',
  async () => {
    const storedRefreshToken = refreshTokenStorage.get();
    if (!storedRefreshToken) return {};

    try {
      const tokens = await refreshToken(storedRefreshToken);
      persist(tokens);
      return {
        user: decodeAppUser(tokens.access_token) ?? undefined,
        token: tokens.access_token,
      };
    } catch {
      refreshTokenStorage.clear();
      pkceSession.clear();
      return {};
    }
  }
);

export const completeLogin = createAsyncThunk<{ user: AppUser; token: string }, string>(
  'account/completeLogin',
  async (code) => {
    const tokens = await exchangeCode(code);
    persist(tokens);

    const user = decodeAppUser(tokens.access_token);
    if (!user) {
      throw new Error('Invalid access token');
    }

    pkceSession.clearPkce();
    return { user, token: tokens.access_token };
  }
);

export const refreshAccessToken = createAsyncThunk<{ user?: AppUser; token?: string }>(
  'account/refreshAccessToken',
  async () => {
    const storedRefreshToken = refreshTokenStorage.get();
    if (!storedRefreshToken) return {};

    const tokens = await refreshToken(storedRefreshToken);
    persist(tokens);
    return {
      user: decodeAppUser(tokens.access_token) ?? undefined,
      token: tokens.access_token,
    };
  }
);

export const logout = createAsyncThunk<boolean>('account/logout', async () => {
  const idToken = pkceSession.getIdToken();
  refreshTokenStorage.clear();
  pkceSession.clear();
  endSession(idToken);
  return true;
});

export const logoutLocal = createAsyncThunk<boolean>('account/logoutLocal', async () => {
  refreshTokenStorage.clear();
  pkceSession.clear();
  return true;
});

const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {
    clearSession(state) {
      state.user = undefined;
      state.token = undefined;
      state.initialized = true;
    },
    setUser(state, action: PayloadAction<AppUser | undefined>) {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.requesting = true;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.requesting = false;
        state.initialized = true;
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.requesting = false;
        state.initialized = true;
      })
      .addCase(completeLogin.pending, (state) => {
        state.requesting = true;
      })
      .addCase(completeLogin.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.requesting = false;
        state.initialized = true;
      })
      .addCase(completeLogin.rejected, (state) => {
        state.requesting = false;
      })
      .addCase(refreshAccessToken.fulfilled, (state, action) => {
        if (action.payload.token) {
          state.token = action.payload.token;
        }
        if (action.payload.user) {
          state.user = action.payload.user;
        }
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = undefined;
        state.token = undefined;
      })
      .addCase(logoutLocal.fulfilled, (state) => {
        state.user = undefined;
        state.token = undefined;
      });
  },
});

export const accountActions = {
  ...accountSlice.actions,
  initializeAuth,
  completeLogin,
  refreshAccessToken,
  logout,
  logoutLocal,
};

export default accountSlice.reducer;
