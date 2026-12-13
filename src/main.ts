import { Notice, Plugin } from 'obsidian';
import {
  analyzeVaultForYear,
  buildWrappedMarkdownSummary,
  getExportFilePath,
  saveBinaryToVault,
  saveTextToVault,
} from './analyzer';
import { renderSummaryCardPng } from './cardRenderer';
import { VaultWrappedModal } from './modal';
import { VaultWrappedSettingTab } from './settings';
import { DEFAULT_SETTINGS, VaultWrappedSettings } from './types';

export default class VaultWrappedPlugin extends Plugin {
  settings: VaultWrappedSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addRibbonIcon('sparkles', 'Open Vault Wrapped 2026', () => {
      new VaultWrappedModal(this.app, this.settings).open();
    });

    this.addCommand({
      id: 'open-wrapped-dashboard',
      name: 'Open year-in-review dashboard',
      callback: () => {
        new VaultWrappedModal(this.app, this.settings).open();
      },
    });

    this.addCommand({
      id: 'export-wrapped-card-png',
      name: 'Export summary card as PNG',
      callback: () => {
        void this.quickExportPng();
      },
    });

    this.addCommand({
      id: 'create-wrapped-markdown-note',
      name: 'Create year-in-review Markdown note',
      callback: () => {
        void this.quickExportMarkdown();
      },
    });

    this.addSettingTab(new VaultWrappedSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    const loaded = (await this.loadData()) as Partial<VaultWrappedSettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async quickExportPng(): Promise<void> {
    try {
      const stats = await analyzeVaultForYear(this.app, this.settings);
      const png = await renderSummaryCardPng(stats, this.settings.showWatermarkOnCard);
      const filePath = getExportFilePath(
        this.settings.outputFolder,
        `Vault-Wrapped-${stats.year}.png`,
      );
      await saveBinaryToVault(this.app, filePath, png);
      new Notice(`Saved summary card to ${filePath}`);
    } catch (err) {
      console.error('Vault Wrapped 2026 quick PNG export error:', err);
      new Notice('Failed to export summary card.');
    }
  }

  private async quickExportMarkdown(): Promise<void> {
    try {
      const stats = await analyzeVaultForYear(this.app, this.settings);
      const md = buildWrappedMarkdownSummary(stats);
      const filePath = getExportFilePath(
        this.settings.outputFolder,
        `Vault-Wrapped-${stats.year}.md`,
      );
      const file = await saveTextToVault(this.app, filePath, md);
      new Notice(`Saved summary note to ${file.path}`);
      await this.app.workspace.getLeaf(true).openFile(file);
    } catch (err) {
      console.error('Vault Wrapped 2026 quick Markdown export error:', err);
      new Notice('Failed to save Markdown summary note.');
    }
  }
}
