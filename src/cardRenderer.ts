import { VaultWrappedStats } from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

/**
 * Renders a crisp 1080x1350 editorial PNG summary card purely via Canvas 2D.
 * Zero network calls, zero external fonts, works offline on desktop and mobile.
 */
export async function renderSummaryCardPng(
  stats: VaultWrappedStats,
  showWatermark: boolean,
): Promise<ArrayBuffer> {
  const width = 1080;
  const height = 1350;
  const canvas = createEl('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  // Deep Obsidian editorial background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0f0c1d');
  bg.addColorStop(0.55, '#191430');
  bg.addColorStop(1, '#100d1f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient soft glows
  const glow1 = ctx.createRadialGradient(900, 180, 20, 900, 180, 420);
  glow1.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
  glow1.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(180, 1180, 20, 180, 1180, 400);
  glow2.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  glow2.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Subtle editorial border frame
  drawRoundedRect(ctx, 40, 40, width - 80, height - 80, 28);
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
  const mono = '"JetBrains Mono", "Fira Code", Consolas, monospace';

  // Top header eyebrow
  ctx.fillStyle = '#c4b5fd';
  ctx.font = `600 22px ${mono}`;
  ctx.fillText(`VAULT WRAPPED // ${stats.year}`, 84, 116);

  // Archetype pill on top right
  const badgeText = stats.archetype.badge;
  ctx.font = `700 20px ${mono}`;
  const badgeW = ctx.measureText(badgeText).width + 44;
  drawRoundedRect(ctx, width - 84 - badgeW, 84, badgeW, 44, 22);
  ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ede9fe';
  ctx.fillText(badgeText, width - 84 - badgeW + 22, 113);

  // Vault title & archetype
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 54px ${sans}`;
  const displayVault =
    stats.vaultName.length > 22 ? `${stats.vaultName.slice(0, 21)}…` : stats.vaultName;
  ctx.fillText(displayVault, 84, 198);

  ctx.fillStyle = '#a78bfa';
  ctx.font = `700 32px ${sans}`;
  ctx.fillText(stats.archetype.title, 84, 248);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `400 23px ${sans}`;
  ctx.fillText(stats.archetype.subtitle, 84, 286);

  // 4 KPI Bento Cards (2x2)
  const kpis = [
    { label: 'TOTAL WORDS', value: formatCompact(stats.totalWordsInYear), sub: `${stats.averageWordsPerNote} avg / note` },
    { label: 'ACTIVE NOTES', value: formatCompact(stats.notesActiveInYear), sub: `${stats.notesCreatedInYear} newly created` },
    { label: 'LONGEST STREAK', value: `${stats.longestStreakDays}d`, sub: `${stats.activeDaysCount} active days` },
    { label: 'PEAK HOUR', value: stats.peakHourLabel, sub: `Top month: ${stats.mostActiveMonthName}` },
  ];

  const cardW = 440;
  const cardH = 152;
  const gapX = 32;
  const gapY = 26;
  const startX = 84;
  const startY = 334;

  for (let i = 0; i < kpis.length; i += 1) {
    const item = kpis[i];
    if (!item) continue;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = startX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 18px ${mono}`;
    ctx.fillText(item.label, cx + 28, cy + 40);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 50px ${sans}`;
    ctx.fillText(item.value, cx + 28, cy + 100);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = `400 20px ${sans}`;
    ctx.fillText(item.sub, cx + 28, cy + 132);
  }

  // 52-week Writing Heatmap container
  const hmX = 84;
  const hmY = 690;
  const hmW = width - 168;
  const hmH = 224;
  drawRoundedRect(ctx, hmX, hmY, hmW, hmH, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 21px ${mono}`;
  ctx.fillText(`WRITING HEATMAP (${stats.year})`, hmX + 28, hmY + 42);

  const colors = [
    'rgba(255, 255, 255, 0.08)',
    '#4c1d95',
    '#6d28d9',
    '#8b5cf6',
    '#c4b5fd',
  ];

  const firstDayOffset = new Date(stats.year, 0, 1).getDay();
  const cellSize = 13;
  const cellGap = 3.2;
  const gridStartX = hmX + 28;
  const gridStartY = hmY + 68;

  for (let i = 0; i < stats.dailyActivity.length; i += 1) {
    const day = stats.dailyActivity[i];
    if (!day) continue;
    const slot = firstDayOffset + i;
    const week = Math.floor(slot / 7);
    const dow = slot % 7;
    if (week >= 53) continue;
    const x = gridStartX + week * (cellSize + cellGap);
    const y = gridStartY + dow * (cellSize + cellGap);
    ctx.fillStyle = colors[day.level] ?? colors[0] ?? '#2e294e';
    drawRoundedRect(ctx, x, y, cellSize, cellSize, 3);
    ctx.fill();
  }

  // Top Tags Section
  const tagY = 954;
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 21px ${mono}`;
  ctx.fillText('TOP TAGS', 84, tagY);

  let pillX = 84;
  let pillY = tagY + 24;
  const tagsToDraw = stats.topTags.slice(0, 6);
  if (tagsToDraw.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = `400 22px ${sans}`;
    ctx.fillText('No tags found in this period.', 84, pillY + 34);
  } else {
    ctx.font = `600 22px ${sans}`;
    for (const t of tagsToDraw) {
      const label = `#${t.tag}  ${t.count}`;
      const tw = ctx.measureText(label).width + 38;
      if (pillX + tw > width - 84) {
        pillX = 84;
        pillY += 58;
      }
      drawRoundedRect(ctx, pillX, pillY, tw, 46, 23);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f5f3ff';
      ctx.fillText(label, pillX + 19, pillY + 31);
      pillX += tw + 14;
    }
  }

  // Monthly Mini Sparkline Bar Chart
  const barSectionY = 1126;
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 21px ${mono}`;
  ctx.fillText('MONTHLY CADENCE', 84, barSectionY);

  const maxMonthly = Math.max(1, ...stats.monthlyNotes);
  const monthLabels = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const barW = 54;
  const barGap = 22;
  const barMaxH = 84;
  const barBaseY = barSectionY + 106;

  for (let m = 0; m < 12; m += 1) {
    const val = stats.monthlyNotes[m] ?? 0;
    const h = Math.max(6, Math.round((val / maxMonthly) * barMaxH));
    const bx = 84 + m * (barW + barGap);
    const by = barBaseY - h;

    drawRoundedRect(ctx, bx, by, barW, h, 8);
    ctx.fillStyle = m === stats.mostActiveMonthIndex ? '#a78bfa' : 'rgba(167, 139, 250, 0.38)';
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 18px ${mono}`;
    const lbl = monthLabels[m] ?? '';
    ctx.fillText(lbl, bx + 20, barBaseY + 26);
  }

  // Subtle footer
  if (showWatermark) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.font = `500 18px ${mono}`;
    ctx.fillText('100% LOCAL · ZERO TELEMETRY · VAULT WRAPPED 2026', 84, height - 68);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to encode PNG blob'));
    }, 'image/png');
  });

  return blob.arrayBuffer();
}
