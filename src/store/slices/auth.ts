import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

// Auth
import { beginLogin } from '../../auth/keycloak';
import { accountActions } from './account';

// Interfaces
import type { AppUser } from '../../interfaces/appUser';
import type { User } from '../../interfaces/user';

// Legacy UI reads `state.auth.user` (Spotify-shaped User). Keycloak is the source of truth
// via the `account` slice, so mirror its user into this slice as a compatibility adapter.
const toLegacyImages = (avatarUrl?: string): User['images'] => {
  if (!avatarUrl) return undefined;
  return [
    { url: avatarUrl, height: 0, width: 0 },
    { url: avatarUrl, height: 0, width: 0 },
  ];
};

const toLegacyUser = (user: AppUser): User => ({
  id: user.id,
  username: user.username,
  fullName: user.fullName,
  display_name: user.fullName || user.username,
  email: user.email,
  avatarUrl: user.avatarUrl,
  images: toLegacyImages(user.avatarUrl),
});

const initialState: { token?: string; playerLoaded: boolean; user?: User; requesting: boolean } = {
  user: undefined,
  requesting: false,
  playerLoaded: false,
  token: undefined,
};

export const loginToSpotify = createAsyncThunk<{ token?: string; loaded: boolean }>(
  'auth/loginToSpotify',
  async () => {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    await beginLogin(returnTo);
    return { token: undefined, loaded: true };
  }
);

export const fetchUser = createAsyncThunk('auth/fetchUser', async (_, thunkAPI) => {
  const state = thunkAPI.getState() as { account?: { user?: AppUser } };
  const accountUser = state.account?.user;
  return accountUser ? toLegacyUser(accountUser) : undefined;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setRequesting(state, action: PayloadAction<{ requesting: boolean }>) {
      state.requesting = action.payload.requesting;
    },
    setToken(state, action: PayloadAction<{ token?: string }>) {
      state.token = action.payload.token;
    },
    setPlayerLoaded(state, action: PayloadAction<{ playerLoaded: boolean }>) {
      state.playerLoaded = action.payload.playerLoaded;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(accountActions.initializeAuth.fulfilled, (state, action) => {
        state.user = action.payload.user ? toLegacyUser(action.payload.user) : undefined;
        state.token = action.payload.token;
      })
      .addCase(accountActions.completeLogin.fulfilled, (state, action) => {
        state.user = toLegacyUser(action.payload.user);
        state.token = action.payload.token;
      })
      .addCase(accountActions.refreshAccessToken.fulfilled, (state, action) => {
        if (action.payload.token) state.token = action.payload.token;
        if (action.payload.user) state.user = toLegacyUser(action.payload.user);
      })
      .addCase(accountActions.fetchCurrentUser.fulfilled, (state, action) => {
        state.user = toLegacyUser(action.payload);
      })
      .addCase(accountActions.updateAvatar.fulfilled, (state, action) => {
        state.user = toLegacyUser(action.payload);
      })
      .addCase(accountActions.refreshAvatarUrl.fulfilled, (state, action) => {
        if (state.user) {
          state.user = {
            ...state.user,
            avatarUrl: action.payload.avatarUrl,
            images: toLegacyImages(action.payload.avatarUrl),
          };
        }
      })
      .addCase(accountActions.logout.fulfilled, (state) => {
        state.user = undefined;
        state.token = undefined;
      })
      .addCase(accountActions.logoutLocal.fulfilled, (state) => {
        state.user = undefined;
        state.token = undefined;
      })
      .addCase(accountActions.clearSession, (state) => {
        state.user = undefined;
        state.token = undefined;
      });
  },
});

export const authActions = { ...authSlice.actions, loginToSpotify, fetchUser };

export default authSlice.reducer;
