# Poppy changelog automation

Auto-syncs Poppy's App Store release notes to the Framer changelog on
[getpoppy.app/changelog](https://getpoppy.app/changelog) and to Discord.

## How it works

```
App Store (iTunes Lookup API)
        │  daily check
        ▼
GitHub Action  ──►  categorize into Feature / Improvement / Fix / Backend
        │
        ├──►  commit data/changelog.json   ──►  Framer component fetches it  ──►  website updates
        └──►  post embed to Discord
```

The Framer component no longer hardcodes versions — it fetches `data/changelog.json`
from this repo. The Action keeps that file in sync, so the site and Discord update
themselves whenever a new App Store version ships. No App Store Connect credentials
are needed; the public iTunes Lookup API supplies the version, date, and release notes.

## One-time setup

### 1. Create the GitHub repo
Create a repo (e.g. `poppy-changelog`) and push these files. The default branch must be `main`.

### 2. Add repo secrets
**Settings → Secrets and variables → Actions → New repository secret**

| Secret | Required | What it is |
|---|---|---|
| `DISCORD_WEBHOOK_URL` | yes | In Discord: Server Settings → Integrations → Webhooks → New Webhook, pick the channel, Copy URL. |
| `ANTHROPIC_API_KEY` | optional | Enables higher-quality LLM categorization. Without it, a keyword heuristic is used (already accurate on your past releases — verified). Get one at console.anthropic.com. |

### 3. Allow the Action to commit
**Settings → Actions → General → Workflow permissions → Read and write permissions.**

### 4. Point the Framer component at the JSON
In `framer/Changelog.tsx`, replace `YOUR_GITHUB_USER` in the default `dataUrl` with your repo path, or just set it in Framer's property panel:

```
https://raw.githubusercontent.com/<user>/poppy-changelog/main/data/changelog.json
```

Then in Framer, open your existing Changelog code component, replace its contents with
`framer/Changelog.tsx`, and set **Data Source** in the right-hand panel. Everything else
(fonts, colors, filters, spacing) is unchanged. Publish the site once.

> CORS note: `raw.githubusercontent.com` allows cross-origin requests and refreshes within
> minutes. If you prefer longer CDN caching, you can use
> `https://cdn.jsdelivr.net/gh/<user>/poppy-changelog@main/data/changelog.json` instead.

### 5. Done
The workflow runs once every 4 days. Trigger it now to test: **Actions → Update changelog → Run workflow.**

## Two publishing modes

**Fully automatic (default)** — `.github/workflows/changelog.yml` is active. New versions
go straight to the site and Discord.

**Draft & approve (optional)** — if you'd rather review each release first:
1. Disable `changelog.yml` (Actions tab → ⋯ → Disable workflow).
2. Enable `changelog-pr.yml` and `announce-on-merge.yml`.

Now a new version opens a Pull Request with the categorized `changelog.json` for you to
edit/approve. Merging it publishes to the site and posts to Discord. (Don't run both modes
at once or Discord posts twice.)

## Categories

Changes map to the same four tags your component already uses:

- **Feature** — brand-new capabilities
- **Improvement** — refinements, speed, polish of existing things
- **Fix** — bug fixes and reliability
- **Backend** — under-the-hood / infrastructure work

## Test locally

```bash
# Print what would happen without writing files or posting:
DRY_RUN=true node scripts/update-changelog.js

# Real run (needs DISCORD_WEBHOOK_URL; ANTHROPIC_API_KEY optional):
DISCORD_WEBHOOK_URL=... node scripts/update-changelog.js
```

## Files

| File | Purpose |
|---|---|
| `framer/Changelog.tsx` | Drop-in replacement for your Framer code component (fetches JSON) |
| `data/changelog.json` | The data the site and Discord read from (seeded with your current history) |
| `scripts/update-changelog.js` | The fetch → categorize → write → post logic (no npm deps, Node 18+) |
| `.github/workflows/changelog.yml` | Daily auto-publish workflow |
| `.github/workflows/changelog-pr.yml` | Optional approval-mode: opens a PR instead |
| `.github/workflows/announce-on-merge.yml` | Optional approval-mode: posts to Discord on merge |

## Tuning

- **Schedule:** edit the `cron:` lines (UTC). Default is every 4 days at 15:00 UTC.
- **Discord look:** edit the embed in `postToDiscord()` (`scripts/update-changelog.js`).
- **Categorization rules:** edit `heuristicCategorize()` keywords, or the `system` prompt in `llmCategorize()`.
