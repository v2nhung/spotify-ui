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
import { authService } from '../../services/auth';
import { accountService } from '../../services/account';
import { uploadService } from '../../services/uploads';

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

// Coalesce concurrent refreshes (401 interceptor + expiry timer) because Keycloak rotates
// refresh tokens: two parallel requests with the same token would make one fail.
let refreshInFlight: Promise<TokenResponse> | null = null;

const refreshStoredToken = async (): Promise<TokenResponse | undefined> => {
  const storedRefreshToken = refreshTokenStorage.get();
  if (!storedRefreshToken) return undefined;

  if (!refreshInFlight) {
    refreshInFlight = refreshToken(storedRefreshToken).finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
};

export const initializeAuth = createAsyncThunk<{ user?: AppUser; token?: string }>(
  'account/initializeAuth',
  async () => {
    try {
      const tokens = await refreshStoredToken();
      if (!tokens) return {};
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
    const tokens = await refreshStoredToken();
    if (!tokens) return {};

    persist(tokens);
    return {
      user: decodeAppUser(tokens.access_token) ?? undefined,
      token: tokens.access_token,
    };
  }
);

export const fetchCurrentUser = createAsyncThunk<AppUser>(
  'account/fetchCurrentUser',
  async () => {
    const { data } = await authService.fetchCurrentUser();
    return {
      id: data.keycloakId,
      username: data.username,
      email: data.email,
      fullName: data.fullName,
      avatarUrl: data.avatarUrl,
    };
  }
);

export const updateAvatar = createAsyncThunk<AppUser, File>(
  'account/updateAvatar',
  async (file) => {
    const uploadResponse = await uploadService.uploadFile(file, 'avatars');
    const uploadData = uploadResponse.data;
    if (uploadData?.success === false) {
      throw new Error(uploadData.error || 'Upload file failed');
    }

    const objectKey = uploadData?.objectKey;
    if (!objectKey) {
      throw new Error('Upload file did not return an objectKey');
    }

    const userResponse = await accountService.updateMyAvatar(objectKey);
    const updatedUser = userResponse.data;

    return {
      id: updatedUser.keycloakId,
      username: updatedUser.username,
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      avatarUrl: updatedUser.avatarUrl ?? uploadData.url,
    };
  }
);

export const refreshAvatarUrl = createAsyncThunk<{ avatarUrl: string }>(
  'account/refreshAvatarUrl',
  async () => {
    const { data } = await accountService.getAvatarPresignedUrl();
    if (!data?.url) {
      throw new Error('Presign response did not return a URL');
    }
    return { avatarUrl: data.url };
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
      .addCase(refreshAccessToken.rejected, (state) => {
        state.user = undefined;
        state.token = undefined;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = state.user ? { ...state.user, ...action.payload } : action.payload;
      })
      .addCase(updateAvatar.fulfilled, (state, action) => {
        state.user = state.user ? { ...state.user, ...action.payload } : action.payload;
      })
      .addCase(refreshAvatarUrl.fulfilled, (state, action) => {
        if (state.user) {
          state.user = { ...state.user, avatarUrl: action.payload.avatarUrl };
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
  fetchCurrentUser,
  updateAvatar,
  refreshAvatarUrl,
  logout,
  logoutLocal,
};

export default accountSlice.reducer;
