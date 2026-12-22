# Phase 10: OpenPurse in its own repo

Status: done (2026-12-22), apart from step 5's tidying up. Progress is tracked in [PLAN.md](PLAN.md).

The OpenPurse website (`dashboards/nigeria-data-web/`) moves out of `analytics` into a new repo, `TayoFeran/openpurse`. `analytics` keeps everything that builds the warehouse. OpenPurse becomes a separate product that reads from it.

## Why it can move cleanly

The site only **reads** the warehouse. `export_site_data.py` runs the `.sql` files in `queries/` against MotherDuck and writes JSON, and Astro builds static pages from that JSON. The site doesn't import any Python or dbt code from the rest of the repo and never writes to MotherDuck. So the boundary between the two repos is a short list of tables (see [The contract](#the-contract-between-the-repos)).

## Decisions (2026-12-21)

- Repo name **`openpurse`**, **private**.
- **Keep the history**: the site's 16 commits since 2026-11-09 come across. The folder was never renamed, so nothing is lost.
- Done **after GH-44 merged** (#45, done).
- The **Learn video review** (feedback on the inflation pilot, and the note on CPI rebasing) happens in the new repo. #44 stays open until then.
- **No branch protection.** GitHub Free can't protect branches in a private repo. Work still goes through PRs. A local pre-commit check (`no-commit-to-branch`) refuses commits on `main`, which catches the likeliest mistake. GitHub Pro can be added later if collaborators join.
- **Methodology wording:** only the calculations are public. Error reports keep going to `analytics` issues.
- **`dashboards/nigeria-data-web/` is removed from `analytics`** with `git rm` once `openpurse` deploys. It's a full copy, and its history stays in both repos.

## What moves and what stays

| Moves to `openpurse` | Stays in `analytics` |
|---|---|
| `dashboards/nigeria-data-web/**`: the site, `queries/`, `export_site_data.py`, `videos/` | `dbt/`, `pipelines/`, `data/`, the warehouse and `daily-pipeline.yml` |
| `.github/workflows/nigeria-data-web.yml`, as `deploy.yml` | `dashboards/nigeria-data-dashboard/` (the Power BI report) |
| The `site` job in `ci.yml`, as its own `ci.yml` | ADRs 0001-0005: decisions stay in the repo where they were made, and `openpurse` links to them |
| The `video` dependency group and `KOKORO_MODEL_DIR` | #2 (Nigeria Data Dashboard) |
| Issues #35 and #44 | |

The Cloudflare Pages project `openpurse` doesn't change: the workflow uploads the built site directly, so it doesn't matter which repo sends it. **The site's address stays the same.**

## The contract between the repos

`analytics` owns these tables. `openpurse` reads them and nothing else:

| Table | Read by |
|---|---|
| `datamart.nigeria_faac_state_month` | `faac_state_month.sql`, `faac_national_month.sql`, `faac_states.sql` |
| `datamart.nigeria_economy_month` | `economy_month.sql` |
| `datamart.nigeria_economy_year` | `economy_year.sql` |
| `nigeria.nigeria_faac_lga_allocation` | `faac_lga_month.sql`, `faac_lga_states.sql`, `faac_lga_report_errors.sql` |
| `sandbox.nigeria_state` | `faac_states.sql`, `faac_lga_states.sql` |
| `sandbox.nigeria_administration` | `administrations.sql` |

Step 1 checks this list against every query and records it in dbt as an **exposure**, so the dependency is written down where dbt changes are made.

## Steps

Each step is one PR, verified before the next one starts.

### 1. `analytics`: declare the contract (PR)

- Add a dbt exposure `openpurse`, type `application`, that `depends_on` every table above.
- Add `not_null` tests to every column the site uses that doesn't have one yet. Only built-in tests, one `_<model>.yml` per model, as usual.
- **Why:** today, the `site` job in `ci.yml` builds the site on every PR, so a dbt change that breaks a query fails before it merges. After the split, that check lives in another repo and no longer runs on dbt PRs. The exposure and tests are the replacement: renaming or emptying a column the site relies on fails `dbt build` in `analytics`.
- **Verify:** `dbt parse --no-partial-parse`, `dbt ls --select +exposure:openpurse` lists exactly those tables, and `dbt build --target dev --select +exposure:openpurse` passes.

### 2. Create `openpurse` with the history (no PR, a new repo)

1. Make a fresh clone of `analytics` in the scratchpad, so the working clone is never touched.
2. In the clone, `uvx git-filter-repo --subdirectory-filter dashboards/nigeria-data-web`. This rewrites the clone so that the site folder becomes the repo root, keeping only the commits that touched it. `git-filter-repo` isn't installed; `uvx` runs it without installing.
3. `gh repo create TayoFeran/openpurse --private`, then push `main`.
4. Clone it locally to `Portfolio/git worktree/openpurse/`, next to `analytics-merge/`.

- **Verify:** `git log` shows the 16 site commits. `src/`, `queries/` and `videos/` sit at the root. With a local `.env`, `export_site_data.py` against `dev_dwh` and `npm run build` both work.
- Old commit messages mention `analytics` issue and PR numbers (`GH-35`, `#43`). In the new repo, a bare `#43` would link to the wrong place. The README will say that commits before the move refer to `TayoFeran/analytics`.

### 3. `openpurse`: make it stand on its own (PR)

- `pyproject.toml` and `uv.lock` with two groups: `site` (duckdb, python-dotenv: the export) and `video` (kokoro-onnx, soundfile, python-dotenv: laptop only). The versions are the ones `analytics` pins today.
- `.env.example` with `MOTHERDUCK_TOKEN`, `MOTHERDUCK_DATABASE` (`dev_dwh` by default) and `KOKORO_MODEL_DIR`.
- `.pre-commit-config.yaml` (ruff, file checks, the commit-message format, and `no-commit-to-branch` for `main`) and `.claude/CLAUDE.md`, adapted from `analytics`. The `<area>(<+|~|->):` format stays. The `main` check stands in for branch protection, which a private repo on GitHub Free doesn't have.
- Workflows, with the `dashboards/nigeria-data-web/` prefix removed from every path:
  - `deploy.yml`, from `nigeria-data-web.yml`. Triggers: `repository_dispatch` (type `prod-dwh-refreshed`), a push to `main`, and `workflow_dispatch`. It still skips a deploy after a failed refresh, so the site keeps the previous day's version.
  - `ci.yml`: the `site` job (export from `dev_dwh`, `astro check`, build) on every PR.
- Fix the links and usage lines that point into `analytics`: the README's links to ADR 0003 and the Power BI folder, the `Usage` lines in `export_site_data.py` and `narrate.py`, and `videos/README.md`'s link to ADR 0005. Each becomes a full `github.com/TayoFeran/analytics/...` link or a path in the new repo.
- **Methodology page:** "The code and the calculations behind this site are public" becomes "The calculations behind this site are public: [the data models on GitHub](https://github.com/TayoFeran/analytics). If something looks wrong, please [open an issue](https://github.com/TayoFeran/analytics/issues) …". Readers keep a public place to report errors.
- Repo secrets: `MOTHERDUCK_TOKEN`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- **A read-only MotherDuck token.** MotherDuck offers read scaling tokens, which can read but not write. Using one means the site repo can never change `prod_dwh`, even by mistake. Before relying on it, check in MotherDuck's docs that it sees `prod_dwh` straight after the dbt build: read replicas can lag behind briefly. If it doesn't, start with the normal token and switch later.
- **Verify:** CI is green on the PR. After merging, run `deploy.yml` once by hand (`workflow_dispatch`): it deploys, and the site looks the same.

### 4. `analytics`: hand over (PR)

- A fine-grained personal access token, `OPENPURSE_DISPATCH_TOKEN`: repo `openpurse` only, permission *Contents: read and write* (GitHub requires this to send a `repository_dispatch`), expiring in one year. Set a calendar reminder to renew it.
- A last step in `daily-pipeline.yml`, which runs only if every step before it passed: `gh api repos/TayoFeran/openpurse/dispatches -f event_type=prod-dwh-refreshed`.
- Remove `nigeria-data-web.yml`, the `site` job in `ci.yml`, the `video` group (with `uv lock`) and the `KOKORO_MODEL_DIR` line.
- Remove `dashboards/nigeria-data-web/` with `git rm`. Its history stays in both repos.
- Docs: `docs/architecture.md` (the workflow table and the dashboards paragraph), the root README, `.claude/CLAUDE.md`, a short "moved to `openpurse`" note at the top of ADRs 0003 and 0005, and phase 10 marked done in `PLAN.md`.
- **Verify:** after the next `daily-pipeline` run, `deploy.yml` in `openpurse` starts by itself and succeeds, and the site's freshness label shows that day.

Steps 3 and 4 happen **on the same day**. Between them, both repos can deploy to the same Cloudflare project. That's harmless, since they build the same pages, but the window is kept short.

### 5. Finish

- `gh issue transfer` moves #35 and #44 to `openpurse`, with their comments. Moving a public repo's issue to a private one is allowed.
- Copy `videos/out/` (the rendered pilot, never in git) into the new clone, and add `KOKORO_MODEL_DIR` to its `.env`. **The video review picks up from here.**
- Optional: fix the `analytics` description on GitHub, which still calls it the Fabric workspace's Git target.

## Risks

| Risk | What happens | How it's handled |
|---|---|---|
| A dbt change breaks a site query | The site deploy fails the next morning, and the site keeps showing the previous day's data | The step 1 exposure and tests fail in `analytics` first. GitHub emails you about a failed workflow. The site shows "Refresh missed" after 3 days |
| The dispatch token expires | `daily-pipeline`'s last step fails (red), and the site isn't refreshed | The failure is visible and emailed. The calendar reminder comes before the expiry date. `workflow_dispatch` deploys by hand in the meantime |
| Private repo limits | GitHub Free gives private repos 2,000 Actions minutes a month. **Branch protection and rulesets on private repos need GitHub Pro** | Expected use: about 30 deploys of about 3 minutes, plus PR checks, so about 150 minutes a month. No branch protection: PRs by habit, plus the local `no-commit-to-branch` check. A push to `main` that fails to build deploys nothing |
| Both repos deploy during the switch | Two builds of the same pages | Steps 3 and 4 on the same day |
| The read-only token lags behind prod | The site is built from data a few minutes old | Checked in step 3. If it does lag, keep the normal token |
