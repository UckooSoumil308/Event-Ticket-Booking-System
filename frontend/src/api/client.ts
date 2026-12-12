import axios, { AxiosError } from 'axios';
import type { ApiError } from './types';

export const TOKEN_STORAGE_KEY = 'quickets_auth_token';

const baseURL =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extracts a clean user-facing error message from an Axios/API error.
 */
export const extractApiErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string => {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiError>;
    const data = axiosErr.response?.data;

    if (data?.errors && data.errors.length > 0) {
      return data.errors.map((issue) => issue.message).join('. ');
    }

    if (data?.message) {
      return data.message;
    }

    if (axiosErr.message) {
      return axiosErr.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};
