import test from 'node:test';
import assert from 'node:assert/strict';

// Lightweight ESM test importing compiled logic via esbuild or testing core algorithms
import esbuild from 'esbuild';

const built = await esbuild.build({
  entryPoints: ['src/metrics.ts'],
  bundle: true,
  format: 'esm',
  write: false,
});

const code = built.outputFiles[0].text;
const modUrl = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const metrics = await import(modUrl);

test('countWordsBilingual handles Latin, CJK, frontmatter, and code fences', () => {
  const sample = [
    '---',
    'title: Ignore frontmatter words',
    'tags: [test]',
    '---',
    'Hello world from Obsidian!',
    '这是一个测试笔记，共十二个汉字。',
    '```ts',
    'const ignoredCode = 12345;',
    '```',
  ].join('\n');

  const count = metrics.countWordsBilingual(sample);
  // "Hello", "world", "from", "Obsidian" = 4 Latin words + 14 CJK chars ("这是一个测试笔记共十二个汉字")
  assert.equal(count, 18);
});

test('computeLongestStreak finds exact consecutive streak in 2026', () => {
  const active = new Set([
    '2026-01-01',
    '2026-01-02',
    '2026-03-10',
    '2026-03-11',
    '2026-03-12',
    '2026-03-13',
    '2026-03-14',
    '2026-05-01',
  ]);
  const res = metrics.computeLongestStreak(active, 2026);
  assert.equal(res.days, 5);
  assert.equal(res.start, '2026-03-10');
  assert.equal(res.end, '2026-03-14');
});

test('buildDailyHeatmap outputs 365 days for 2026 with accurate intensity levels', () => {
  const dayCounts = new Map([
    ['2026-06-15', { notes: 10, words: 4000 }],
    ['2026-06-16', { notes: 1, words: 100 }],
  ]);
  const hm = metrics.buildDailyHeatmap(dayCounts, 2026);
  assert.equal(hm.length, 365);
  const peak = hm.find((d) => d.date === '2026-06-15');
  const light = hm.find((d) => d.date === '2026-06-16');
  const empty = hm.find((d) => d.date === '2026-01-01');
  assert.equal(peak.level, 4);
  assert.equal(light.level, 1);
  assert.equal(empty.level, 0);
});

test('determineArchetype classifies night owl and streak master properly', () => {
  const streakArch = metrics.determineArchetype({
    peakHour: 23,
    longestStreakDays: 30,
    averageWordsPerNote: 300,
    notesActiveInYear: 60,
    topTagCount: 10,
  });
  assert.equal(streakArch.title, 'Relentless Chronicler');

  const nightArch = metrics.determineArchetype({
    peakHour: 23,
    longestStreakDays: 7,
    averageWordsPerNote: 300,
    notesActiveInYear: 60,
    topTagCount: 10,
  });
  assert.equal(nightArch.title, 'Midnight Architect');
});
