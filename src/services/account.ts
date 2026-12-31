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
  avatarUrl?: string;
  roles?: string[];
}

export interface PresignedUrlResponse {
  objectKey: string;
  url: string;
  expiresInSeconds: number;
}

const registerUser = (payload: RegisterPayload) =>
  http.post<UserResponse>(`${USERS}/auth/register`, payload);

const updateMyAvatar = (objectKey: string) =>
  http.put<UserResponse>(`${USERS}/users/avatar`, { objectKey });

const getAvatarPresignedUrl = () =>
  http.get<PresignedUrlResponse>(`${USERS}/users/avatar/presign`);

export const accountService = { registerUser, updateMyAvatar, getAvatarPresignedUrl };
