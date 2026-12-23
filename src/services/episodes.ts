import axios from './http';
import { config } from '../config';

const USERS = config.apiPaths.users;

/**
 * @description Save one or more episodes to the current user's library.
 */
const saveEpisodes = (ids: string[]) =>
  axios.put(USERS + '/me/library', { uris: ids.map((id) => `spotify:episode:${id}`) });

export const episodesService = {
  saveEpisodes,
};
