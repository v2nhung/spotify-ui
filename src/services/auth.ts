import axios from './http';
import { config } from '../config';

const USERS = config.apiPaths.users;

export interface CurrentUserResponse {
  id: number;
  keycloakId: string;
  username: string;
  email?: string;
  fullName?: string;
  avatarUrl?: string;
  roles?: string[];
}

const fetchCurrentUser = () => axios.get<CurrentUserResponse>(`${USERS}/users/me`);

export const authService = {
  fetchCurrentUser,
};
