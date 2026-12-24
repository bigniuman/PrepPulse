import { Platform } from 'react-native';
import { apiClient } from './apiClient';
import { PracticeSession, RoleCategory } from '../types/api';

export async function createSessionApi(payload: {
  questionId: number;
  durationSec: number;
  starNotes: string;
  audioUri?: string | null;
  webAudioBlob?: Blob | null;
}): Promise<PracticeSession> {
  const formData = new FormData();
  formData.append('questionId', String(payload.questionId));
  formData.append('durationSec', String(Math.max(0, Math.round(payload.durationSec))));
  if (payload.starNotes.trim().length > 0) {
    formData.append('starNotes', payload.starNotes.trim());
  }

  if (Platform.OS === 'web' && payload.webAudioBlob) {
    const ext = payload.webAudioBlob.type.includes('wav')
      ? 'wav'
      : payload.webAudioBlob.type.includes('ogg')
      ? 'ogg'
      : 'webm';
    formData.append('audio', payload.webAudioBlob, `interview-${Date.now()}.${ext}`);
  } else if (payload.audioUri) {
    const uri = payload.audioUri;
    const extMatch = uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'm4a';
    const mimeMap: Record<string, string> = {
      m4a: 'audio/mp4',
      mp4: 'audio/mp4',
      wav: 'audio/wav',
      mp3: 'audio/mpeg',
      webm: 'audio/webm',
      ogg: 'audio/ogg',
      '3gp': 'audio/3gpp',
    };
    formData.append('audio', {
      uri,
      name: `interview-${Date.now()}.${ext}`,
      type: mimeMap[ext] || 'audio/mp4',
    } as unknown as Blob);
  }

  const { data } = await apiClient.post<PracticeSession>('/api/sessions', formData, {
    headers:
      Platform.OS === 'web'
        ? undefined
        : { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function listSessionsApi(params: {
  scope: 'mine' | 'public';
  roleCategory?: RoleCategory;
}): Promise<PracticeSession[]> {
  const { data } = await apiClient.get<PracticeSession[]>('/api/sessions', { params });
  return data;
}

export async function getSessionApi(id: number): Promise<PracticeSession> {
  const { data } = await apiClient.get<PracticeSession>(`/api/sessions/${id}`);
  return data;
}

export async function submitSelfEvalApi(
  sessionId: number,
  payload: {
    selfStar: number;
    selfClarity: number;
    selfTech: number;
    selfRelevance: number;
    selfReflection: string;
    isPublic: boolean;
  }
): Promise<PracticeSession> {
  const { data } = await apiClient.patch<PracticeSession>(
    `/api/sessions/${sessionId}/self-eval`,
    payload
  );
  return data;
}

export async function deleteSessionApi(sessionId: number): Promise<void> {
  await apiClient.delete(`/api/sessions/${sessionId}`);
}
