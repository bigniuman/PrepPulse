import { Platform } from 'react-native';

export const colors = {
  // Pure ceramic studio canvas — zero floating gray/white card soup
  canvas: '#FFFFFF',
  well: '#F4F5F7',
  wellPressed: '#EAECEF',
  deckBg: '#F7F8FA',
  hairline: '#EAECF0',
  hairlineStrong: '#D0D5DD',

  // Typography inks
  ink: '#111318',
  inkSecondary: '#475467',
  inkMuted: '#667085',
  inkSubtle: '#98A2B3',

  // Disciplined studio accents
  signal: '#0F5257',
  signalSoft: '#EBF4F5',
  record: '#D92D20',
  recordSoft: '#FEF3F2',
  positive: '#067647',
  positiveSoft: '#ECFDF3',
  white: '#FFFFFF',
};

export const fonts = {
  sans: Platform.select({
    web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
  mono: Platform.select({
    web: "'Cascadia Mono', 'Cascadia Code', 'SF Mono', 'Consolas', 'JetBrains Mono', monospace",
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};

export const trackMeta: Record<
  string,
  { label: string; shortLabel: string; dot: string }
> = {
  SOFTWARE_ENGINEERING: {
    label: 'Software Engineering',
    shortLabel: 'SWE',
    dot: '#111318',
  },
  FRONTEND_MOBILE: {
    label: 'Frontend & Mobile',
    shortLabel: 'Mobile',
    dot: '#0F5257',
  },
  DATA_AI: {
    label: 'Data & AI',
    shortLabel: 'Data & AI',
    dot: '#4E5BA6',
  },
  TEAM_PROJECT_STAR: {
    label: 'Team Project STAR',
    shortLabel: 'Team STAR',
    dot: '#B54708',
  },
};

export const difficultyLabel: Record<string, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};
