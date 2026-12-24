import { apiClient } from './apiClient';
import { UserStats } from '../types/api';

export async function fetchMyStatsApi(): Promise<UserStats> {
  const { data } = await apiClient.get<UserStats>('/api/stats/me');
  return data;
}
