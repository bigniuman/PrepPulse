import { apiClient } from './apiClient';
import { AuthResponse, RoleCategory, UserProfile } from '../types/api';

export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/login', { email, password });
  return data;
}

export async function registerApi(payload: {
  username: string;
  email: string;
  password: string;
  targetRole: RoleCategory;
}): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/register', payload);
  return data;
}

export async function fetchMeApi(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>('/api/auth/me');
  return data;
}
