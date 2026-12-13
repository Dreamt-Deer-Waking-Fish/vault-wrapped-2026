# Vault Wrapped 2026

Generate a private **2026 Year-in-Review** dashboard, 52-week writing heatmap, tag breakdown, writing streak tracker, hourly rhythm chart, and shareable PNG summary card from your local Obsidian vault.

![Vault Wrapped 2026 Preview](./assets/cover_vault_wrapped_pro.png)

- **100% Local & Private:** Zero telemetry, zero cloud sync, zero network requests. Every calculation and PNG canvas export runs entirely inside your vault.
- **Desktop & Mobile Compatible:** Uses only the official Obsidian Vault and MetadataCache APIs (no Node.js/Electron-only dependencies).
- **Bilingual Word Counting:** Accurately counts both Latin/alphanumeric words and CJK (Chinese, Japanese, Korean) characters while stripping YAML frontmatter and fenced code blocks.

## Features

- **Key Metrics Dashboard:** Active notes in 2026, newly created notes, total words written, average words per note, active days, peak writing hour, and most active month.
- **52-Week Writing Heatmap:** GitHub-style daily activity grid scaled to your vault's writing cadence, styled natively with your active Obsidian theme accent.
- **Writer Archetype:** Automatically assigns your 2026 writer persona (*Relentless Chronicler*, *Midnight Architect*, *Dawn Essayist*, *Deep Synthesizer*, *Knowledge Weaver*, or *Curious Explorer*).
- **Top Tags & Longest Notes:** Ranked breakdown of inline `#tags` and frontmatter tags plus quick clickable links to your longest notes.
- **1-Click Exports:**
  - **Export Summary Card (PNG):** Generates a crisp 1080x1350 editorial PNG card directly into your vault.
  - **Create Markdown Note:** Writes a clean `Vault-Wrapped-2026.md` archival note with wikilinks and metrics tables.
  - **Export JSON Data:** Saves structured `vault-wrapped-2026.json` metrics for custom analysis or offline styling.

## Usage

1. Click the **Sparkles** icon in the left ribbon, or run **Vault Wrapped 2026: Open year-in-review dashboard** from the Command Palette.
2. Explore your 2026 writing stats, heatmap, hourly rhythm, and top tags.
3. Click **Export summary card (PNG)**, **Create Markdown note**, or **Export JSON data** to save outputs directly into your vault.
4. Optional settings allow you to change the target year (e.g., 2025 or 2026), exclude folders (such as `Templates`), toggle modified-note inclusion, and pick an output folder.

## Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/Dreamt-Deer-Waking-Fish/vault-wrapped-2026/releases/latest).
2. Create a folder `<your-vault>/.obsidian/plugins/vault-wrapped-2026/` and copy the three files inside.
3. Reload Obsidian and enable **Vault Wrapped 2026** under **Settings -> Community plugins**.

## Optional Payments & Privacy Disclosure

- **Core Plugin Is 100% Free & Local:** All analytics, dashboard views, Markdown note creation, JSON export, and 1080x1350 PNG summary card exports are permanently free with no account, license key, or internet connection required.
- **Zero Telemetry / Zero Network Calls:** The plugin never transmits note titles, note contents, statistics, or usage events anywhere.
- **Optional Pro Pack (External Download):** If you want extra offline publishing tools for your exported `vault-wrapped-2026.json` or Markdown notes, an optional one-time digital companion bundle (**Vault Wrapped 2026 Offline Pro Pack**, ¥19.90 / ~$2.85 USD) is available externally:
  - **8 Bespoke 4K Editorial & 2027 New Year PNG Card Frame Skins** (Obsidian Amethyst Noir, 2027 Crimson Gold, Kyoto Washi, Swiss Grid, Midnight Constellation, Risograph Mint Coral, Emerald Botanical, Cyber Ink).
  - **Zero-CDN Offline 9:16 Story Card Studio (`HTML`):** Double-click locally in any browser to generate 4-slide WeChat Moments / Xiaohongshu / Instagram Story carousels from your exported JSON.
  - **1-Click Annual Book HTML/PDF Generator:** Compile your favorite 2026 notes into a print-typeset annual book with Table of Contents, monthly dividers, and print-ready PDF styles.
  - **Get the optional Pro Pack:** [Vault Wrapped 2026 Pro Pack (Xiaostarfire)](https://xiaostarfire.com/creators/novadev-studio/products/vault-wrapped-pro-v1/)
  - *International buyers: click `EN` (top-right on the checkout page) to pay via Stripe Credit/Debit Card (guest checkout, no account required). CN buyers can pay directly via WeChat Pay or Alipay.*

## Development

```bash
npm install
npm run lint
npm test
npm run build
```

## License

MIT License. See [LICENSE](./LICENSE).
