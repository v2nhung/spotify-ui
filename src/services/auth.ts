import axios from './http';
import { config } from '../config';

import type { User } from '../interfaces/user';

const USERS = config.apiPaths.users;

const fetchUser = () => axios.get<User>(`${USERS}/me`);

export const authService = {
  fetchUser,
};
