import { apiClient } from './apiClient';
import { Difficulty, Question, RoleCategory } from '../types/api';

export async function listQuestionsApi(params?: {
  roleCategory?: RoleCategory;
  search?: string;
}): Promise<Question[]> {
  const { data } = await apiClient.get<Question[]>('/api/questions', { params });
  return data;
}

export async function drawRandomQuestionApi(roleCategory?: RoleCategory): Promise<Question> {
  const { data } = await apiClient.get<Question>('/api/questions/random', {
    params: roleCategory ? { roleCategory } : undefined,
  });
  return data;
}

export async function getQuestionApi(id: number): Promise<Question> {
  const { data } = await apiClient.get<Question>(`/api/questions/${id}`);
  return data;
}

export async function createQuestionApi(payload: {
  roleCategory: RoleCategory;
  difficulty: Difficulty;
  title: string;
  prompt: string;
  starHints?: string;
}): Promise<Question> {
  const { data } = await apiClient.post<Question>('/api/questions', payload);
  return data;
}
