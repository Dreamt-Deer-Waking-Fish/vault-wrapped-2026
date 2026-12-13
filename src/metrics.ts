import { DailyActivity, WriterArchetype } from './types';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Strip YAML frontmatter and Markdown code fences so word counts reflect real writing.
 * Avoids regex lookbehind for full iOS/mobile Obsidian compatibility.
 */
export function stripMarkdownNoise(content: string): string {
  let text = content;
  if (text.startsWith('---')) {
    const endIdx = text.indexOf('\n---', 3);
    if (endIdx !== -1) {
      text = text.slice(endIdx + 4);
    }
  }
  // Remove fenced code blocks
  text = text.replace(/```[\s\S]*?```/g, ' ');
  // Remove inline code
  text = text.replace(/`[^`\n]+`/g, ' ');
  // Remove URLs
  text = text.replace(/https?:\/\/[^\s)]+/g, ' ');
  return text;
}

/**
 * Bilingual word counter supporting both Latin/alphanumeric words and CJK characters.
 */
export function countWordsBilingual(rawContent: string): number {
  const cleaned = stripMarkdownNoise(rawContent);
  const cjkMatches = cleaned.match(/[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u30FF\uAC00-\uD7AF]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const withoutCjk = cleaned.replace(/[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u30FF\uAC00-\uD7AF]/g, ' ');
  const latinMatches = withoutCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  const latinCount = latinMatches ? latinMatches.length : 0;
  return cjkCount + latinCount;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12:00 AM';
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return '12:00 PM';
  return `${h - 12}:00 PM`;
}

export function computeLongestStreak(activeDateKeys: Set<string>, year: number): {
  days: number;
  start: string;
  end: string;
} {
  let best = 0;
  let bestStart = '';
  let bestEnd = '';
  let current = 0;
  let currentStart = '';

  const cursor = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31);

  while (cursor <= endDate) {
    const key = formatDateKey(cursor);
    if (activeDateKeys.has(key)) {
      if (current === 0) {
        currentStart = key;
      }
      current += 1;
      if (current > best) {
        best = current;
        bestStart = currentStart;
        bestEnd = key;
      }
    } else {
      current = 0;
      currentStart = '';
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return { days: best, start: bestStart, end: bestEnd };
}

export function buildDailyHeatmap(
  dayCounts: Map<string, { notes: number; words: number }>,
  year: number,
): DailyActivity[] {
  const result: DailyActivity[] = [];
  let maxScore = 0;

  for (const val of dayCounts.values()) {
    const score = val.notes + Math.floor(val.words / 400);
    if (score > maxScore) maxScore = score;
  }

  const cursor = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31);

  while (cursor <= endDate) {
    const key = formatDateKey(cursor);
    const entry = dayCounts.get(key);
    const notes = entry ? entry.notes : 0;
    const words = entry ? entry.words : 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (notes > 0 && maxScore > 0) {
      const ratio = (notes + Math.floor(words / 400)) / maxScore;
      if (ratio >= 0.75) level = 4;
      else if (ratio >= 0.45) level = 3;
      else if (ratio >= 0.2) level = 2;
      else level = 1;
    }
    result.push({ date: key, notes, words, level });
    cursor.setDate(cursor.getDate() + 1);
  }

  return result;
}

export function determineArchetype(params: {
  peakHour: number;
  longestStreakDays: number;
  averageWordsPerNote: number;
  notesActiveInYear: number;
  topTagCount: number;
}): WriterArchetype {
  const { peakHour, longestStreakDays, averageWordsPerNote, notesActiveInYear, topTagCount } = params;

  if (longestStreakDays >= 21) {
    return {
      title: 'Relentless Chronicler',
      subtitle: 'Consistency turned daily thoughts into a durable archive.',
      badge: 'STREAK MASTER',
    };
  }
  if (peakHour >= 22 || peakHour <= 4) {
    return {
      title: 'Midnight Architect',
      subtitle: 'Your sharpest ideas crystallize after the world goes quiet.',
      badge: 'NIGHT OWL',
    };
  }
  if (peakHour >= 5 && peakHour <= 9) {
    return {
      title: 'Dawn Essayist',
      subtitle: 'You claim the morning hours to think clearly before the noise begins.',
      badge: 'EARLY RISER',
    };
  }
  if (averageWordsPerNote >= 700) {
    return {
      title: 'Deep Synthesizer',
      subtitle: 'You favor long-form clarity over fleeting fragments.',
      badge: 'LONG-FORM',
    };
  }
  if (notesActiveInYear >= 200 || topTagCount >= 30) {
    return {
      title: 'Knowledge Weaver',
      subtitle: 'You connect dense webs of atomic notes into living systems.',
      badge: 'GARDENER',
    };
  }
  return {
    title: 'Curious Explorer',
    subtitle: 'Every note in your vault captures a new spark of inquiry.',
    badge: 'EXPLORER',
  };
}
