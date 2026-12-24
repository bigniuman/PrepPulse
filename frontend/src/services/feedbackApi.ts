import { apiClient } from './apiClient';
import { PeerFeedback } from '../types/api';

export async function listFeedbackApi(sessionId: number): Promise<PeerFeedback[]> {
  const { data } = await apiClient.get<PeerFeedback[]>(`/api/sessions/${sessionId}/feedback`);
  return data;
}

export async function submitFeedbackApi(
  sessionId: number,
  payload: {
    starScore: number;
    clarityScore: number;
    techScore: number;
    relevanceScore: number;
    comment: string;
  }
): Promise<PeerFeedback> {
  const { data } = await apiClient.post<PeerFeedback>(
    `/api/sessions/${sessionId}/feedback`,
    payload
  );
  return data;
}
