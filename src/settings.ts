import { App, PluginSettingTab, Setting } from 'obsidian';
import type VaultWrappedPlugin from './main';
import { PRO_PACK_URL } from './types';

export class VaultWrappedSettingTab extends PluginSettingTab {
  private readonly plugin: VaultWrappedPlugin;

  constructor(app: App, plugin: VaultWrappedPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName('Target year')
      .setDesc('Calendar year to include in your wrapped summary.')
      .addText((text) =>
        text
          .setPlaceholder('2026')
          .setValue(String(this.plugin.settings.targetYear))
          .onChange(async (value) => {
            const parsed = Number.parseInt(value.trim(), 10);
            if (!Number.isNaN(parsed) && parsed >= 2000 && parsed <= 2100) {
              this.plugin.settings.targetYear = parsed;
              await this.plugin.saveSettings();
            }
          }),
      );

    new Setting(containerEl)
      .setName('Excluded folders')
      .setDesc('Comma-separated folder paths to skip during local vault scanning.')
      .addText((text) =>
        text
          .setPlaceholder('templates, archive')
          .setValue(this.plugin.settings.excludedFolders)
          .onChange(async (value) => {
            this.plugin.settings.excludedFolders = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Include modified notes')
      .setDesc('Count notes created earlier that were edited during the target year.')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.includeModifiedNotes)
          .onChange(async (value) => {
            this.plugin.settings.includeModifiedNotes = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Export folder')
      .setDesc('Optional vault folder for exported PNG cards, Markdown notes, and JSON files. Leave blank for vault root.')
      .addText((text) =>
        text
          .setPlaceholder('Wrapped')
          .setValue(this.plugin.settings.outputFolder)
          .onChange(async (value) => {
            this.plugin.settings.outputFolder = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Show footer on PNG card')
      .setDesc('Include a subtle local-privacy footer at the bottom of exported summary cards.')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showWatermarkOnCard)
          .onChange(async (value) => {
            this.plugin.settings.showWatermarkOnCard = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl).setName('Optional Pro Pack').setHeading();

    new Setting(containerEl)
      .setName('Offline Studio & Annual Book Pro Pack')
      .setDesc(
        'All plugin analytics and PNG card export are free and 100% local. The optional offline Pro Pack adds 8 4K editorial card frames, a 9:16 multi-slide story studio, and a 1-click Annual Book HTML/PDF generator.',
      )
      .addButton((btn) =>
        btn.setButtonText('Open Pro Pack').onClick(() => {
          window.open(PRO_PACK_URL, '_blank', 'noopener,noreferrer');
        }),
      );
  }
}
