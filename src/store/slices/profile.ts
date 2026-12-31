import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

// Services
import { userService } from '../../services/users';
import { playlistService } from '../../services/playlists';

// Interfaces
import { accountActions } from './account';
import type { RootState } from '../store';
import type { AppUser } from '../../interfaces/appUser';
import type { User } from '../../interfaces/user';
import type { Track, TrackWithSave } from '../../interfaces/track';
import type { Artist } from '../../interfaces/artist';
import type { Pagination } from '../../interfaces/api';
import type { Playlist } from '../../interfaces/playlists';

const mergeAccountUser = (user: User, accountUser: AppUser): User => {
  const avatarUrl = accountUser.avatarUrl;
  return {
    ...user,
    username: accountUser.username,
    fullName: accountUser.fullName,
    display_name: accountUser.fullName || accountUser.username,
    email: accountUser.email,
    avatarUrl,
    images: avatarUrl
      ? [
          { url: avatarUrl, height: 0, width: 0 },
          { url: avatarUrl, height: 0, width: 0 },
        ]
      : user.images,
  };
};

const initialState: {
  user: User | null;
  artists: Artist[];
  following: boolean;
  playlists: Playlist[];
  songs: TrackWithSave[];
} = {
  songs: [],
  user: null,
  artists: [],
  playlists: [],
  following: false,
};

const fetchMyArtists = createAsyncThunk<Artist[], void>(
  'profile/fetchMyArtists',
  async (_, api) => {
    const response = await userService.fetchFollowedArtists({ limit: 50 });
    return response.data.artists.items;
  }
);

const fetchPlaylists = createAsyncThunk<Playlist[], string>(
  'profile/fetchMyPlaylists',
  async (id, api) => {
    const response = await playlistService.getPlaylists(id, { limit: 50 });
    return response.data.items;
  }
);

const fetchMyTracks = createAsyncThunk<TrackWithSave[], void>(
  'profile/fetchMyTracks',
  async (_, api) => {
    const response = await userService.fetchTopTracks({
      limit: 50,
      timeRange: 'short_term',
    });
    const tracks = response.data.items;

    const saved = await userService
      .checkSavedTracks(tracks.map((t) => t.id))
      .then((res) => res.data);

    return tracks.map((track, i) => {
      return {
        ...track,
        saved: saved[i],
      };
    });
  }
);

const fetchCurrentUserData = createAsyncThunk<[Artist[], TrackWithSave[]], void>(
  'profile/fetchCurrentUserData',
  async (_, api) => {
    const promises = [
      userService.fetchFollowedArtists({ limit: 10 }),
      userService.fetchTopTracks({
        limit: 10,
        timeRange: 'short_term',
      }),
    ];

    const responses = await Promise.all(promises).then((res) => res.map((r) => r.data));
    const [artistsResponse, tracksResponse]: [
      {
        artists: Pagination<Artist>;
      },
      Pagination<Track>
    ] = responses as any;

    const artists = artistsResponse.artists.items;
    const tracks = tracksResponse.items;

    const saved = await userService
      .checkSavedTracks(tracks.map((t) => t.id))
      .then((res) => res.data);

    const tracksWithSave: TrackWithSave[] = tracks.map((track, i) => {
      return {
        ...track,
        saved: saved[i],
      };
    });

    return [artists, tracksWithSave];
  }
);

const fetchUser = createAsyncThunk<[User, Playlist[], boolean], string>(
  'profile/fetchUser',
  async (id, api) => {
    const { auth } = api.getState() as RootState;
    const user = auth.user;

    if (user && user.id === id) {
      api.dispatch(fetchCurrentUserData());
    }

    const promises = [
      // `/users/{id}` was removed Feb 2026. For the current user we already have the `/me`
      // profile in auth; for other users it returns null and the page degrades gracefully.
      user && user.id === id ? Promise.resolve({ data: user }) : userService.getUser(id),
      playlistService.getPlaylists(id, { limit: 10 }).catch(() => {
        return {
          data: {
            items: [],
            total: 0,
            limit: 0,
            offset: 0,
            next: null,
            previous: null,
          } as unknown as Pagination<Playlist>,
        };
      }),
      user && user.id === id
        ? userService.checkFollowingUsers([id]).catch(() => {
            return { data: [true] };
          })
        : Promise.resolve({ data: [true] }),
    ];
    const responses = await Promise.all(promises);
    const [userData, playlistsData, following] = responses;

    return [
      userData.data as User,
      (playlistsData.data as Pagination<Playlist>).items,
      (following.data as boolean[])[0],
    ];
  }
);

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    removeUser: (state) => {
      state.user = null;
      state.following = false;
      state.playlists = [];
      state.artists = [];
      state.songs = [];
    },
    setLinkedStateForTrack: (state, action) => {
      state.songs = state.songs.map((track) => {
        if (track.id === action.payload.id) {
          return {
            ...track,
            saved: action.payload.saved,
          };
        }
        return track;
      });
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchUser.fulfilled, (state, action) => {
      state.user = action.payload[0];
      state.playlists = action.payload[1];
      state.following = action.payload[2];
    });
    builder.addCase(accountActions.fetchCurrentUser.fulfilled, (state, action) => {
      if (!state.user) return;
      state.user = mergeAccountUser(state.user, action.payload);
    });
    builder.addCase(accountActions.updateAvatar.fulfilled, (state, action) => {
      if (!state.user) return;
      state.user = mergeAccountUser(state.user, action.payload);
    });
    builder.addCase(accountActions.refreshAvatarUrl.fulfilled, (state, action) => {
      if (!state.user) return;
      const avatarUrl = action.payload.avatarUrl;
      state.user = {
        ...state.user,
        avatarUrl,
        images: [
          { url: avatarUrl, height: 0, width: 0 },
          { url: avatarUrl, height: 0, width: 0 },
        ],
      };
    });
    builder.addCase(fetchMyArtists.fulfilled, (state, action) => {
      state.artists = action.payload;
    });
    builder.addCase(fetchCurrentUserData.fulfilled, (state, action) => {
      state.artists = action.payload[0];
      state.songs = action.payload[1];
    });
    builder.addCase(fetchPlaylists.fulfilled, (state, action) => {
      state.playlists = action.payload.filter((p) => p.public);
    });
    builder.addCase(fetchMyTracks.fulfilled, (state, action) => {
      state.songs = action.payload;
    });
  },
});

export const profileActions = {
  fetchUser,
  fetchPlaylists,
  fetchMyArtists,
  fetchMyTracks,
  ...profileSlice.actions,
};

export default profileSlice.reducer;
