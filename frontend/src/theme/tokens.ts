export const colors = {
  bg: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2FA',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  ink: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#64748B',
  primary: '#1E40AF',
  primaryBright: '#2563EB',
  primarySoft: '#DBEAFE',
  accent: '#0D9488',
  accentSoft: '#CCFBF1',
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  success: '#059669',
  successSoft: '#D1FAE5',
  white: '#FFFFFF',
};

export const trackStyles: Record<
  string,
  { label: string; shortLabel: string; bg: string; text: string; border: string }
> = {
  SOFTWARE_ENGINEERING: {
    label: 'Software Engineering',
    shortLabel: 'SWE',
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
  },
  FRONTEND_MOBILE: {
    label: 'Frontend & Mobile',
    shortLabel: 'Mobile/FE',
    bg: '#F5F3FF',
    text: '#6D28D9',
    border: '#DDD6FE',
  },
  DATA_AI: {
    label: 'Data & AI',
    shortLabel: 'Data/AI',
    bg: '#F0FDFA',
    text: '#0F766E',
    border: '#99F6E4',
  },
  TEAM_PROJECT_STAR: {
    label: 'Team Project STAR',
    shortLabel: 'Project STAR',
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
  },
};

export const difficultyStyles: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  EASY: { label: 'Easy', bg: '#ECFDF5', text: '#047857' },
  MEDIUM: { label: 'Medium', bg: '#EFF6FF', text: '#1D4ED8' },
  HARD: { label: 'Hard', bg: '#FEF2F2', text: '#B91C1C' },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};
