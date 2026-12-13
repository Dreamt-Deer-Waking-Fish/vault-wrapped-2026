export interface VaultWrappedSettings {
  targetYear: number;
  excludedFolders: string;
  includeModifiedNotes: boolean;
  outputFolder: string;
  showWatermarkOnCard: boolean;
}

export const DEFAULT_SETTINGS: VaultWrappedSettings = {
  targetYear: 2026,
  excludedFolders: 'templates, Templates',
  includeModifiedNotes: true,
  outputFolder: '',
  showWatermarkOnCard: true,
};

export interface TagCount {
  tag: string;
  count: number;
}

export interface TopNoteInfo {
  title: string;
  path: string;
  words: number;
  backlinks: number;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  notes: number;
  words: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WriterArchetype {
  title: string;
  subtitle: string;
  badge: string;
}

export interface VaultWrappedStats {
  year: number;
  vaultName: string;
  generatedAt: string;
  totalVaultNotes: number;
  notesCreatedInYear: number;
  notesActiveInYear: number;
  totalWordsInYear: number;
  averageWordsPerNote: number;
  activeDaysCount: number;
  longestStreakDays: number;
  longestStreakStart: string;
  longestStreakEnd: string;
  peakHour: number; // 0..23
  peakHourLabel: string;
  hourlyDistribution: number[]; // length 24
  weekdayDistribution: number[]; // length 7, Sun..Sat
  monthlyNotes: number[]; // length 12
  monthlyWords: number[]; // length 12
  mostActiveMonthIndex: number; // 0..11
  mostActiveMonthName: string;
  topTags: TagCount[];
  topNotesByWords: TopNoteInfo[];
  topLinkedNotes: TopNoteInfo[];
  dailyActivity: DailyActivity[];
  archetype: WriterArchetype;
}

export const PRO_PACK_URL =
  'https://xiaostarfire.com/creators/novadev-studio/products/vault-wrapped-pro-v1/';
