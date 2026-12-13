import { App, Modal, Notice } from 'obsidian';
import {
  analyzeVaultForYear,
  buildWrappedMarkdownSummary,
  getExportFilePath,
  saveBinaryToVault,
  saveTextToVault,
} from './analyzer';
import { renderSummaryCardPng } from './cardRenderer';
import { MONTH_NAMES } from './metrics';
import { PRO_PACK_URL, VaultWrappedSettings, VaultWrappedStats } from './types';

export class VaultWrappedModal extends Modal {
  private readonly settings: VaultWrappedSettings;
  private stats: VaultWrappedStats | null = null;

  constructor(app: App, settings: VaultWrappedSettings) {
    super(app);
    this.settings = settings;
  }

  onOpen(): void {
    this.modalEl.addClass('vw-modal');
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('p', {
      text: `Scanning your vault for ${this.settings.targetYear} writing activity...`,
      cls: 'vw-loading',
    });

    void this.loadAndRender();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private async loadAndRender(): Promise<void> {
    try {
      this.stats = await analyzeVaultForYear(this.app, this.settings);
      this.renderDashboard(this.stats);
    } catch (err) {
      console.error('Vault Wrapped 2026 analysis error:', err);
      this.contentEl.empty();
      this.contentEl.createEl('p', {
        text: 'Unable to analyze vault notes. Check the console for details.',
        cls: 'vw-error',
      });
    }
  }

  private renderDashboard(stats: VaultWrappedStats): void {
    const { contentEl } = this;
    contentEl.empty();

    // Header
    const header = contentEl.createDiv({ cls: 'vw-header' });
    const titleWrap = header.createDiv({ cls: 'vw-title-wrap' });
    titleWrap.createSpan({
      text: `Vault Wrapped ${stats.year}`,
      cls: 'vw-eyebrow',
    });
    titleWrap.createEl('h2', {
      text: stats.vaultName,
      cls: 'vw-title',
    });

    const archetypeBox = header.createDiv({ cls: 'vw-archetype' });
    archetypeBox.createSpan({
      text: stats.archetype.badge,
      cls: 'vw-badge',
    });
    archetypeBox.createDiv({
      text: stats.archetype.title,
      cls: 'vw-archetype-title',
    });
    archetypeBox.createDiv({
      text: stats.archetype.subtitle,
      cls: 'vw-archetype-sub',
    });

    // Action bar
    const actions = contentEl.createDiv({ cls: 'vw-actions' });

    const pngBtn = actions.createEl('button', {
      text: 'Export summary card (PNG)',
      cls: 'mod-cta',
    });
    pngBtn.addEventListener('click', () => {
      void this.handleExportPng(stats);
    });

    const mdBtn = actions.createEl('button', {
      text: 'Create Markdown note',
    });
    mdBtn.addEventListener('click', () => {
      void this.handleExportMarkdown(stats);
    });

    const jsonBtn = actions.createEl('button', {
      text: 'Export JSON data',
    });
    jsonBtn.addEventListener('click', () => {
      void this.handleExportJson(stats);
    });

    // KPI grid
    const kpiGrid = contentEl.createDiv({ cls: 'vw-kpi-grid' });
    const kpis = [
      {
        label: 'Total words',
        value: stats.totalWordsInYear.toLocaleString(),
        hint: `${stats.averageWordsPerNote.toLocaleString()} avg words per note`,
      },
      {
        label: 'Active notes',
        value: stats.notesActiveInYear.toLocaleString(),
        hint: `${stats.notesCreatedInYear.toLocaleString()} created in ${stats.year}`,
      },
      {
        label: 'Longest streak',
        value: `${stats.longestStreakDays} days`,
        hint: `${stats.activeDaysCount} active days overall`,
      },
      {
        label: 'Peak writing hour',
        value: stats.peakHourLabel,
        hint: `Most active month: ${stats.mostActiveMonthName}`,
      },
    ];
    for (const item of kpis) {
      const card = kpiGrid.createDiv({ cls: 'vw-kpi-card' });
      card.createDiv({ text: item.label, cls: 'vw-kpi-label' });
      card.createDiv({ text: item.value, cls: 'vw-kpi-value' });
      card.createDiv({ text: item.hint, cls: 'vw-kpi-hint' });
    }

    // Heatmap
    const hmSection = contentEl.createDiv({ cls: 'vw-section' });
    hmSection.createEl('h3', {
      text: `Writing heatmap (${stats.year})`,
      cls: 'vw-section-title',
    });
    const hmWrap = hmSection.createDiv({ cls: 'vw-heatmap-scroll' });
    const hmGrid = hmWrap.createDiv({ cls: 'vw-heatmap-grid' });

    const firstDayOffset = new Date(stats.year, 0, 1).getDay();
    for (let pad = 0; pad < firstDayOffset; pad += 1) {
      hmGrid.createDiv({ cls: 'vw-cell vw-cell-empty' });
    }
    for (const day of stats.dailyActivity) {
      const cell = hmGrid.createDiv({
        cls: `vw-cell vw-cell-l${day.level}`,
      });
      cell.setAttr(
        'aria-label',
        `${day.date}: ${day.notes} notes, ${day.words.toLocaleString()} words`,
      );
      cell.setAttr(
        'title',
        `${day.date}: ${day.notes} notes, ${day.words.toLocaleString()} words`,
      );
    }

    // Two-column details: Top tags & Hourly rhythm
    const split = contentEl.createDiv({ cls: 'vw-split' });

    const tagCol = split.createDiv({ cls: 'vw-section' });
    tagCol.createEl('h3', { text: 'Top tags', cls: 'vw-section-title' });
    if (stats.topTags.length === 0) {
      tagCol.createEl('p', {
        text: 'No tags found in notes from this period.',
        cls: 'vw-muted',
      });
    } else {
      const pillWrap = tagCol.createDiv({ cls: 'vw-tag-pills' });
      for (const t of stats.topTags) {
        const pill = pillWrap.createSpan({ cls: 'vw-tag-pill' });
        pill.createSpan({ text: `#${t.tag}`, cls: 'vw-tag-name' });
        pill.createSpan({ text: String(t.count), cls: 'vw-tag-count' });
      }
    }

    const hourCol = split.createDiv({ cls: 'vw-section' });
    hourCol.createEl('h3', { text: 'Hourly writing rhythm', cls: 'vw-section-title' });
    const barChart = hourCol.createDiv({ cls: 'vw-bar-chart' });
    const maxHour = Math.max(1, ...stats.hourlyDistribution);
    for (let h = 0; h < 24; h += 1) {
      const count = stats.hourlyDistribution[h] ?? 0;
      const bucket = Math.min(10, Math.round((count / maxHour) * 10));
      const barCol = barChart.createDiv({ cls: 'vw-bar-col' });
      const bar = barCol.createDiv({ cls: `vw-bar vw-bar-h${bucket}` });
      bar.setAttr('title', `${String(h).padStart(2, '0')}:00 — ${count} notes`);
    }
    const axis = hourCol.createDiv({ cls: 'vw-bar-axis' });
    axis.createSpan({ text: '00:00' });
    axis.createSpan({ text: '06:00' });
    axis.createSpan({ text: '12:00' });
    axis.createSpan({ text: '18:00' });
    axis.createSpan({ text: '23:00' });

    // Monthly & Top notes
    const split2 = contentEl.createDiv({ cls: 'vw-split' });

    const monthCol = split2.createDiv({ cls: 'vw-section' });
    monthCol.createEl('h3', { text: 'Monthly breakdown', cls: 'vw-section-title' });
    const monthList = monthCol.createDiv({ cls: 'vw-month-list' });
    const maxM = Math.max(1, ...stats.monthlyNotes);
    for (let m = 0; m < 12; m += 1) {
      const val = stats.monthlyNotes[m] ?? 0;
      const bucket = Math.min(10, Math.round((val / maxM) * 10));
      const row = monthList.createDiv({ cls: 'vw-month-row' });
      row.createSpan({
        text: (MONTH_NAMES[m] ?? '').slice(0, 3),
        cls: 'vw-month-label',
      });
      const track = row.createDiv({ cls: 'vw-month-track' });
      track.createDiv({ cls: `vw-month-fill vw-w${bucket}` });
      row.createSpan({ text: String(val), cls: 'vw-month-val' });
    }

    const notesCol = split2.createDiv({ cls: 'vw-section' });
    notesCol.createEl('h3', { text: 'Longest notes', cls: 'vw-section-title' });
    if (stats.topNotesByWords.length === 0) {
      notesCol.createEl('p', {
        text: 'No notes matched this year.',
        cls: 'vw-muted',
      });
    } else {
      const list = notesCol.createEl('ul', { cls: 'vw-note-list' });
      for (const note of stats.topNotesByWords) {
        const li = list.createEl('li', { cls: 'vw-note-item' });
        const link = li.createEl('a', {
          text: note.title,
          cls: 'vw-note-link',
        });
        link.addEventListener('click', (evt) => {
          evt.preventDefault();
          void this.app.workspace.openLinkText(note.path, '', false);
          this.close();
        });
        li.createSpan({
          text: `${note.words.toLocaleString()} words`,
          cls: 'vw-note-meta',
        });
      }
    }

    // Subtle optional Pro Pack disclosure footer
    const footer = contentEl.createDiv({ cls: 'vw-pro-footer' });
    footer.createSpan({
      text: '100% local processing. Optional offline Pro Pack adds 8 4K editorial skins, 9:16 multi-slide story studio, and 1-click Annual Book PDF builder: ',
      cls: 'vw-muted',
    });
    const link = footer.createEl('a', {
      text: 'View Pro Pack',
      href: PRO_PACK_URL,
      cls: 'vw-pro-link',
    });
    link.setAttr('target', '_blank');
    link.setAttr('rel', 'noopener noreferrer');
  }

  private async handleExportPng(stats: VaultWrappedStats): Promise<void> {
    try {
      const buffer = await renderSummaryCardPng(
        stats,
        this.settings.showWatermarkOnCard,
      );
      const filePath = getExportFilePath(
        this.settings.outputFolder,
        `Vault-Wrapped-${stats.year}.png`,
      );
      await saveBinaryToVault(this.app, filePath, buffer);
      new Notice(`Saved summary card to ${filePath}`);
    } catch (err) {
      console.error('Vault Wrapped 2026 PNG export error:', err);
      new Notice('Failed to export summary card.');
    }
  }

  private async handleExportMarkdown(stats: VaultWrappedStats): Promise<void> {
    try {
      const md = buildWrappedMarkdownSummary(stats);
      const filePath = getExportFilePath(
        this.settings.outputFolder,
        `Vault-Wrapped-${stats.year}.md`,
      );
      const file = await saveTextToVault(this.app, filePath, md);
      new Notice(`Saved summary note to ${file.path}`);
      await this.app.workspace.getLeaf(true).openFile(file);
    } catch (err) {
      console.error('Vault Wrapped 2026 Markdown export error:', err);
      new Notice('Failed to save Markdown summary note.');
    }
  }

  private async handleExportJson(stats: VaultWrappedStats): Promise<void> {
    try {
      const json = JSON.stringify(stats, null, 2);
      const filePath = getExportFilePath(
        this.settings.outputFolder,
        `vault-wrapped-${stats.year}.json`,
      );
      await saveTextToVault(this.app, filePath, json);
      new Notice(`Exported JSON stats to ${filePath}`);
    } catch (err) {
      console.error('Vault Wrapped 2026 JSON export error:', err);
      new Notice('Failed to export JSON stats.');
    }
  }
}
