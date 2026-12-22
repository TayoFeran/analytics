# Architecture

How data moves from public sources to tables you can query, and what runs it.

## Overview

```text
                         GitHub Actions: daily-pipeline.yml (05:00 UTC, on merge, or by hand)
                         ┌──────────────────────────────────────────────────────────────────┐
                         │                                                                  │
 World Bank API ─────────▶ pipelines/nigeria/load_world_bank_indicators.py ─┐                       │
 data/nigeria/faac/oagf/ ─▶ pipelines/nigeria/load_faac_oagf_reports.py ────┴▶ bronze ─dbt▶ silver ─dbt▶ gold
                         │                                          (raw)    (views)     (tables)│
                         └──────────────────────────────────────────────────────────────────┘
                                                        MotherDuck: prod_dwh

```

## Projects

The repo and warehouse are shared by unrelated projects. Every layer is organized by project first: `pipelines/<project>/`, `bronze/<project>/<source>/`, `silver/<project>/<source>/` and `gold/<project>/`. `bronze` and `silver` are shared schemas, so their tables and views start with the project name. Today's projects: `nigeria` (World Bank indicators and FAAC allocations) and `sandbox` (ad-hoc and shared tables such as `fo_calendar`).

## Layers

| Layer | Where the code is | MotherDuck schema | Built by | What a row is |
|---|---|---|---|---|
| bronze | `pipelines/<project>/load_<source>_<what>.py` writes it, and `dbt/models/motherduck/bronze/<project>/<source>/` declares it as a dbt source | `bronze` (shared; tables named `<project>_<source>_<what>`) | the load script | the raw API value, plus `extracted_at` |
| silver | `dbt/models/motherduck/silver/<project>/<source>/` | `silver` (shared; models named `stg_<project>_<source>__<entity>`) | dbt (views) | one cleaned, typed observation |
| gold | `dbt/models/motherduck/gold/<schema>/` | one schema per subfolder: `nigeria`, `sandbox`, `datamart` | dbt (tables) | a business-ready fact, e.g. one month of the FX rate |
| seeds | `dbt/seeds/<schema>/` | one schema per subfolder: `sandbox` | dbt (`dbt seed`, part of `dbt build`) | a row of a small hand-maintained reference list, e.g. a state and its zone |

Dashboards built on gold live in `dashboards/<dashboard-name>/`, one folder per dashboard, holding its design files and, later, its Power BI project. Today: `dashboards/nigeria-data-dashboard/` (#2).

The public website, [OpenPurse](https://openpurse.pages.dev), is built from gold too, but lives in its own private repo, `TayoFeran/openpurse`. It only reads `prod_dwh`. The tables it reads are recorded in the dbt exposure `openpurse` (`dbt/models/motherduck/gold/_openpurse__exposure.yml`), so check that before renaming or dropping a gold column.

Gold tables today:

| Table | Grain | Source |
|---|---|---|
| `nigeria.nigeria_gdp` | one row per year | World Bank `NY.GDP.MKTP.CD` |
| `nigeria.nigeria_gdp_naira` | one row per year | World Bank `NY.GDP.MKTP.CN` |
| `nigeria.nigeria_gdp_growth` | one row per year | World Bank `NY.GDP.MKTP.KD.ZG` |
| `nigeria.nigeria_population` | one row per year | World Bank `SP.POP.TOTL` |
| `nigeria.nigeria_fx_rate` | one row per month | World Bank `DPANUSSPB` |
| `nigeria.nigeria_consumer_price_index` | one row per month | World Bank `CPTOTNSXN` |
| `nigeria.nigeria_faac_state_allocation` | one row per state per month (`state_month`) | OAGF reports, state table: six revenue lines, five deduction lines, totals computed and checked against the printed ones (#36) |
| `nigeria.nigeria_faac_lga_allocation` | one row per council per month (`lga_month`) | OAGF reports, LGA table: the 774 councils' allocations by line |
| `nigeria.nigeria_faac_report_figure` | one row per printed figure (`figure_key`) | OAGF reports: every state and council figure with its printed column header and line |
| `sandbox.fo_calendar` | one row per day, 1990-01-01 to today | generated |
| `datamart.nigeria_faac_state_month` | one row per state per month (`state_month`) | `nigeria_faac_state_allocation`, with every amount also in US dollars at the month's official exchange rate. Fact table of the Nigeria Data Dashboard's FAAC section |
| `datamart.nigeria_economy_month` | one row per month (`month_date`), from 2010 | official exchange rate and CPI, with the year-on-year change in each. Monthly fact table of the dashboard's Economy section |
| `datamart.nigeria_economy_year` | one row per year (`year_date`), from 1990 | GDP in US dollars and naira, real growth, population, GDP per person and the year's average exchange rate. Yearly fact table of the Economy section |

Reference lists (dbt seeds, in `sandbox`):

| Table | Grain | What it's for |
|---|---|---|
| `sandbox.nigeria_state` | one row per state (36 + FCT) | geopolitical zone and region (North/South) of each state |
| `sandbox.nigeria_administration` | one row per administration | president, party, term dates and the first month attributed to each, from Obasanjo (1999) |
| `sandbox.nigeria_lga` | one row per council (774) | council names, keyed by state and the council's number in the OAGF LGA table |
| `sandbox.nigeria_faac_state_column_line`, `sandbox.nigeria_faac_lga_column_line` | one row per printed column header | which FAAC line each OAGF column header belongs to |
| `sandbox.nigeria_faac_state_column_override` | one row per month and column | the few columns whose printed header is wrong that month |

## Environments

| | dev | prod |
|---|---|---|
| MotherDuck database | `dev_dwh` | `prod_dwh` |
| Written by | you, locally, and the `ci` workflow on PRs | only the `daily-pipeline` workflow |
| Extract setting | `MOTHERDUCK_DATABASE=dev_dwh` (default) | `MOTHERDUCK_DATABASE=prod_dwh` |
| dbt | `--target dev` (default) | `--target prod` |

The two databases have identical schemas, and the dbt source reads `{{ target.database }}`, so prod models only ever read prod bronze. dbt also has a `ci` target, an in-memory DuckDB used by `dbt parse` in pre-commit and CI, with no token or network.

## Automation

| What | Where | Runs |
|---|---|---|
| Local checks | `.pre-commit-config.yaml` | every `git commit`: file checks, ruff, mypy, sqlfmt, dbt parse, commit message format |
| `ci` workflow | `.github/workflows/ci.yml` | every PR (checks + `dbt build --target dev`) and push to `main` (checks) |
| `daily-pipeline` workflow | `.github/workflows/daily-pipeline.yml` | 05:00 UTC daily, on merges that change `dbt/`, `pipelines/` or `data/`, and by hand. Its last step tells `TayoFeran/openpurse` to rebuild and deploy the website |

Secrets: `MOTHERDUCK_TOKEN` lives in `.env` locally (gitignored) and as a GitHub Actions repository secret. `OPENPURSE_DISPATCH_TOKEN` is a GitHub Actions secret only: it lets `daily-pipeline` start the deploy in `openpurse`, and expires after a year ([runbook](runbooks/daily-pipeline.md)). The Cloudflare secrets live in `openpurse`.

## FAAC: moved from Fabric

FAAC moved to MotherDuck in #17: the hand-refined workbooks moved to the repo, and `nigeria.nigeria_faac_income` and `nigeria.nigeria_faac_deduction` replaced Fabric's `DWH.nigeria.faac_income` and `faac_deduction`. The migration was reconciled row by row against Fabric. Every difference traced back to a bug in the Fabric notebooks, the largest being a net-amount fallback that understated net allocations by about ₦4.48 trillion. The details are in #17.

In #36 those workbooks were replaced by the original OAGF reports, with local governments added: `data/nigeria/faac/oagf/`, `nigeria.nigeria_faac_state_allocation` and `nigeria.nigeria_faac_lga_allocation` ([ADR 0004](decisions/0004-faac-from-oagf-reports.md)). The workbooks are kept in `archive/nigeria/faac/`.

Fabric was retired on 2026-11-02: the Git integration was disconnected, the `Analytics_Engineering` workspace deleted, and the Fabric item folders removed from the repo (they remain in git history before that date). See [decision 0001](decisions/0001-motherduck-over-fabric.md).
