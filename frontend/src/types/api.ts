export type RoleCategory =
  | 'SOFTWARE_ENGINEERING'
  | 'FRONTEND_MOBILE'
  | 'DATA_AI'
  | 'TEAM_PROJECT_STAR';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export const ROLE_CATEGORIES: RoleCategory[] = [
  'SOFTWARE_ENGINEERING',
  'FRONTEND_MOBILE',
  'DATA_AI',
  'TEAM_PROJECT_STAR',
];

export const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  targetRole: RoleCategory;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserProfile;
}

export interface Question {
  id: number;
  roleCategory: RoleCategory;
  difficulty: Difficulty;
  title: string;
  prompt: string;
  starHints: string;
  custom: boolean;
  createdById: number | null;
  createdByUsername: string;
  createdAt: string;
}

export interface PracticeSession {
  id: number;
  userId: number;
  username: string;
  questionId: number;
  roleCategory: RoleCategory;
  difficulty: Difficulty;
  questionTitle: string;
  questionPrompt: string;
  audioUrl: string | null;
  durationSec: number;
  starNotes: string | null;
  selfStar: number | null;
  selfClarity: number | null;
  selfTech: number | null;
  selfRelevance: number | null;
  selfAverage: number | null;
  selfReflection: string | null;
  isPublic: boolean;
  feedbackCount: number;
  peerAverage: number | null;
  createdAt: string;
}

export interface PeerFeedback {
  id: number;
  sessionId: number;
  reviewerId: number;
  reviewerUsername: string;
  starScore: number;
  clarityScore: number;
  techScore: number;
  relevanceScore: number;
  averageScore: number;
  comment: string;
  createdAt: string;
}

export interface UserStats {
  totalSessions: number;
  evaluatedSessions: number;
  publicSessions: number;
  peerFeedbackGiven: number;
  peerFeedbackReceived: number;
  avgSelfStar: number;
  avgSelfClarity: number;
  avgSelfTech: number;
  avgSelfRelevance: number;
  overallSelfAverage: number;
  avgPeerStar: number;
  avgPeerClarity: number;
  avgPeerTech: number;
  avgPeerRelevance: number;
  overallPeerAverage: number;
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}
