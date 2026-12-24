import { AxiosError } from 'axios';
import { ApiErrorPayload } from '../types/api';

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): {
  message: string;
  fieldErrors?: Record<string, string>;
} {
  const axiosErr = err as AxiosError<ApiErrorPayload>;
  if (axiosErr?.response?.data) {
    const data = axiosErr.response.data;
    return {
      message: data.message || data.error || fallback,
      fieldErrors: data.fieldErrors,
    };
  }
  if (axiosErr?.message?.includes('Network Error')) {
    return {
      message: 'Cannot reach the PrepPulse backend server. Make sure Spring Boot is running on port 8080.',
    };
  }
  return { message: fallback };
}
