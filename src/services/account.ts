import http from './http';
import { config } from '../config';

const USERS = config.apiPaths.users;

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  fullName?: string;
}

export interface UserResponse {
  id: number;
  keycloakId: string;
  username: string;
  email: string;
  fullName?: string;
  roles?: string[];
}

const registerUser = (payload: RegisterPayload) =>
  http.post<UserResponse>(`${USERS}/auth/register`, payload);

export const accountService = { registerUser };
