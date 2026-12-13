import { App, TFile, normalizePath } from 'obsidian';
import {
  MONTH_NAMES,
  buildDailyHeatmap,
  computeLongestStreak,
  countWordsBilingual,
  determineArchetype,
  formatDateKey,
  formatHourLabel,
} from './metrics';
import { TagCount, TopNoteInfo, VaultWrappedSettings, VaultWrappedStats } from './types';

function parseExcludedFolders(raw: string): string[] {
  return raw
    .split(',')
    .map((entry) => normalizePath(entry.trim()))
    .filter((entry) => entry.length > 0);
}

function isFileExcluded(filePath: string, excludedFolders: string[]): boolean {
  const normalized = normalizePath(filePath);
  for (const folder of excludedFolders) {
    if (normalized === folder || normalized.startsWith(`${folder}/`)) {
      return true;
    }
  }
  return false;
}

function parseFrontmatterDate(value: unknown): Date | null {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }
  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(str);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = match[4] ? Number(match[4]) : 12;
  const minute = match[5] ? Number(match[5]) : 0;
  const parsed = new Date(year, month, day, hour, minute);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function analyzeVaultForYear(
  app: App,
  settings: VaultWrappedSettings,
): Promise<VaultWrappedStats> {
  const year = settings.targetYear;
  const excluded = [...parseExcludedFolders(settings.excludedFolders), app.vault.configDir];
  const allFiles = app.vault.getMarkdownFiles();
  const eligibleFiles = allFiles.filter((file) => !isFileExcluded(file.path, excluded));

  // Precompute incoming backlink counts from Obsidian's resolvedLinks map
  const backlinkCounts = new Map<string, number>();
  const resolved = app.metadataCache.resolvedLinks;
  for (const sourcePath of Object.keys(resolved)) {
    const targets = resolved[sourcePath];
    if (!targets) continue;
    for (const targetPath of Object.keys(targets)) {
      backlinkCounts.set(targetPath, (backlinkCounts.get(targetPath) ?? 0) + 1);
    }
  }

  let notesCreatedInYear = 0;
  let notesActiveInYear = 0;
  let totalWordsInYear = 0;

  const hourlyDistribution = new Array<number>(24).fill(0);
  const weekdayDistribution = new Array<number>(7).fill(0);
  const monthlyNotes = new Array<number>(12).fill(0);
  const monthlyWords = new Array<number>(12).fill(0);
  const dayCounts = new Map<string, { notes: number; words: number }>();
  const activeDateKeys = new Set<string>();
  const tagMap = new Map<string, number>();
  const noteRecords: TopNoteInfo[] = [];

  for (const file of eligibleFiles) {
    const cache = app.metadataCache.getFileCache(file);
    const fm = cache?.frontmatter;
    const fmCreated =
      parseFrontmatterDate(fm?.created) ??
      parseFrontmatterDate(fm?.date) ??
      parseFrontmatterDate(fm?.created_at);

    const createdDate = fmCreated ?? new Date(file.stat.ctime);
    const modifiedDate = new Date(file.stat.mtime);

    const createdInYear = createdDate.getFullYear() === year;
    const modifiedInYear = modifiedDate.getFullYear() === year;

    if (!createdInYear && !(settings.includeModifiedNotes && modifiedInYear)) {
      continue;
    }

    if (createdInYear) {
      notesCreatedInYear += 1;
    }
    notesActiveInYear += 1;

    const activityDate = createdInYear ? createdDate : modifiedDate;
    const content = await app.vault.cachedRead(file);
    const words = countWordsBilingual(content);
    totalWordsInYear += words;

    const hour = activityDate.getHours();
    const weekday = activityDate.getDay();
    const month = activityDate.getMonth();
    const dateKey = formatDateKey(activityDate);

    hourlyDistribution[hour] = (hourlyDistribution[hour] ?? 0) + 1;
    weekdayDistribution[weekday] = (weekdayDistribution[weekday] ?? 0) + 1;
    monthlyNotes[month] = (monthlyNotes[month] ?? 0) + 1;
    monthlyWords[month] = (monthlyWords[month] ?? 0) + words;

    activeDateKeys.add(dateKey);
    const prev = dayCounts.get(dateKey) ?? { notes: 0, words: 0 };
    dayCounts.set(dateKey, { notes: prev.notes + 1, words: prev.words + words });

    // Extract tags from Obsidian metadata cache
    const seenTagsForFile = new Set<string>();
    if (cache?.tags) {
      for (const item of cache.tags) {
        const cleaned = item.tag.replace(/^#/, '').trim().toLowerCase();
        if (cleaned) seenTagsForFile.add(cleaned);
      }
    }
    const fmTags: unknown = fm?.tags ?? fm?.tag;
    if (Array.isArray(fmTags)) {
      for (const t of fmTags) {
        if (typeof t === 'string') {
          const cleaned = t.replace(/^#/, '').trim().toLowerCase();
          if (cleaned) seenTagsForFile.add(cleaned);
        }
      }
    } else if (typeof fmTags === 'string') {
      for (const part of fmTags.split(/[,\s]+/)) {
        const cleaned = part.replace(/^#/, '').trim().toLowerCase();
        if (cleaned) seenTagsForFile.add(cleaned);
      }
    }
    for (const tag of seenTagsForFile) {
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
    }

    noteRecords.push({
      title: file.basename,
      path: file.path,
      words,
      backlinks: backlinkCounts.get(file.path) ?? 0,
    });
  }

  let peakHour = 21;
  let peakHourVal = -1;
  for (let h = 0; h < 24; h += 1) {
    const count = hourlyDistribution[h] ?? 0;
    if (count > peakHourVal) {
      peakHourVal = count;
      peakHour = h;
    }
  }

  let mostActiveMonthIndex = 0;
  let mostActiveMonthVal = -1;
  for (let m = 0; m < 12; m += 1) {
    const count = monthlyNotes[m] ?? 0;
    if (count > mostActiveMonthVal) {
      mostActiveMonthVal = count;
      mostActiveMonthIndex = m;
    }
  }

  const topTags: TagCount[] = Array.from(tagMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, count]) => ({ tag, count }));

  const topNotesByWords = [...noteRecords]
    .sort((a, b) => b.words - a.words)
    .slice(0, 5);

  const topLinkedNotes = [...noteRecords]
    .filter((n) => n.backlinks > 0)
    .sort((a, b) => b.backlinks - a.backlinks)
    .slice(0, 5);

  const streak = computeLongestStreak(activeDateKeys, year);
  const dailyActivity = buildDailyHeatmap(dayCounts, year);
  const averageWordsPerNote =
    notesActiveInYear > 0 ? Math.round(totalWordsInYear / notesActiveInYear) : 0;

  const archetype = determineArchetype({
    peakHour,
    longestStreakDays: streak.days,
    averageWordsPerNote,
    notesActiveInYear,
    topTagCount: topTags[0]?.count ?? 0,
  });

  return {
    year,
    vaultName: app.vault.getName(),
    generatedAt: new Date().toISOString(),
    totalVaultNotes: eligibleFiles.length,
    notesCreatedInYear,
    notesActiveInYear,
    totalWordsInYear,
    averageWordsPerNote,
    activeDaysCount: activeDateKeys.size,
    longestStreakDays: streak.days,
    longestStreakStart: streak.start,
    longestStreakEnd: streak.end,
    peakHour,
    peakHourLabel: formatHourLabel(peakHour),
    hourlyDistribution,
    weekdayDistribution,
    monthlyNotes,
    monthlyWords,
    mostActiveMonthIndex,
    mostActiveMonthName: MONTH_NAMES[mostActiveMonthIndex] ?? 'January',
    topTags,
    topNotesByWords,
    topLinkedNotes,
    dailyActivity,
    archetype,
  };
}

export function buildWrappedMarkdownSummary(stats: VaultWrappedStats): string {
  const tagList =
    stats.topTags.length > 0
      ? stats.topTags.map((t) => `- \`#${t.tag}\` — ${t.count} notes`).join('\n')
      : '- No tags recorded yet';

  const topNotesList =
    stats.topNotesByWords.length > 0
      ? stats.topNotesByWords
          .map((n, i) => `${i + 1}. [[${n.title}]] — ${n.words.toLocaleString()} words`)
          .join('\n')
      : '- No notes recorded yet';

  const topLinkedList =
    stats.topLinkedNotes.length > 0
      ? stats.topLinkedNotes
          .map((n, i) => `${i + 1}. [[${n.title}]] — ${n.backlinks} backlinks`)
          .join('\n')
      : '- No backlinks found yet';

  const streakLine =
    stats.longestStreakDays > 0
      ? `${stats.longestStreakDays} days (${stats.longestStreakStart} to ${stats.longestStreakEnd})`
      : '0 days';

  return [
    '---',
    `type: vault-wrapped`,
    `year: ${stats.year}`,
    `generated: ${stats.generatedAt}`,
    '---',
    '',
    `# Vault Wrapped ${stats.year} — ${stats.vaultName}`,
    '',
    `> **Writer archetype:** ${stats.archetype.title} (${stats.archetype.badge})  `,
    `> ${stats.archetype.subtitle}`,
    '',
    '## Key numbers',
    '',
    '| Metric | Value |',
    '| :--- | :--- |',
    `| Notes active in ${stats.year} | ${stats.notesActiveInYear.toLocaleString()} |`,
    `| New notes created | ${stats.notesCreatedInYear.toLocaleString()} |`,
    `| Total words written | ${stats.totalWordsInYear.toLocaleString()} |`,
    `| Average words per note | ${stats.averageWordsPerNote.toLocaleString()} |`,
    `| Active writing days | ${stats.activeDaysCount} |`,
    `| Longest writing streak | ${streakLine} |`,
    `| Peak writing hour | ${stats.peakHourLabel} |`,
    `| Most active month | ${stats.mostActiveMonthName} |`,
    '',
    '## Top tags',
    '',
    tagList,
    '',
    '## Longest notes',
    '',
    topNotesList,
    '',
    '## Most connected notes',
    '',
    topLinkedList,
    '',
    '---',
    '*Generated 100% locally with Vault Wrapped 2026.*',
    '',
  ].join('\n');
}

export function getExportFilePath(
  outputFolder: string,
  filename: string,
): string {
  const folder = normalizePath(outputFolder.trim());
  return folder.length > 0 ? normalizePath(`${folder}/${filename}`) : normalizePath(filename);
}

export async function ensureParentFolder(app: App, filePath: string): Promise<void> {
  const parts = filePath.split('/');
  if (parts.length <= 1) return;
  parts.pop();
  let current = '';
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    const existing = app.vault.getAbstractFileByPath(current);
    if (!existing) {
      await app.vault.createFolder(current);
    }
  }
}

export async function saveTextToVault(
  app: App,
  filePath: string,
  content: string,
): Promise<TFile> {
  await ensureParentFolder(app, filePath);
  const existing = app.vault.getFileByPath(filePath);
  if (existing) {
    await app.vault.process(existing, () => content);
    return existing;
  }
  return app.vault.create(filePath, content);
}

export async function saveBinaryToVault(
  app: App,
  filePath: string,
  data: ArrayBuffer,
): Promise<TFile> {
  await ensureParentFolder(app, filePath);
  const existing = app.vault.getFileByPath(filePath);
  if (existing) {
    await app.vault.modifyBinary(existing, data);
    return existing;
  }
  return app.vault.createBinary(filePath, data);
}
