import http from './http';
import { config } from '../config';

const USERS = config.apiPaths.users;

export interface UploadObjectResponse {
  objectKey?: string;
  fileName?: string;
  url?: string;
  contentType?: string;
  size?: number;
  success?: boolean;
  error?: string;
}

const uploadFile = (file: File, folder?: string) => {
  const formData = new FormData();
  formData.append('file', file);
  return http.post<UploadObjectResponse>(
    `${USERS}/users/uploads`,
    formData,
    folder ? { params: { folder } } : undefined
  );
};

export const uploadService = {
  uploadFile,
};
