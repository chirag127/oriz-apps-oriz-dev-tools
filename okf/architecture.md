---
type: Architecture
title: "Architecture"
description: "How oriz-dev-tools builds and serves 16 browser-only developer utilities at /dev-tools/."
tags: [architecture, nextjs, cloudflare, dev-tools]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
---

# Architecture

## Repository location

- Since 2026-12-11 this repo is a submodule of the `oriz-apps` umbrella at `apps/oriz-dev-tools/`
  (it was at `repos/own/public/oriz-dev-tools` before).
- The build has no paths outside the repo. Kit packages are vendored in `vendor/*.tgz`; new
  tarballs come from `C:/ws/repos/own/public/oriz-kit/.tarballs` (`../../../oriz-misc/subs/oriz-kit/.tarballs` from the repo root).

## Routes and basePath

- `next.config.mjs` sets `basePath: '/dev-tools'`, `output: 'export'` and `trailingSlash: true`.
- `wrangler.jsonc` serves `./out` with `assets.base_path: '/dev-tools'`, `not_found_handling: '404-page'` and `html_handling: 'auto-trailing-slash'`.
- No `main` Worker script is configured, so static asset requests do not invoke Worker code.

## Tool groups (16 routes)

- **JSON & Data**: `/json/`, `/json-to-ts/`, `/convert/`, `/diff/`, `/value-score/`
- **Encoding & Security**: `/jwt/`, `/hash/`, `/base64/`, `/url-encode/`, `/uuid/`
- **Patterns, SQL & Cron**: `/regex/`, `/cron/`, `/sql/`
- **Network, Time & Diagrams**: `/timestamp/`, `/subnet/`, `/diagram/`

## Build pipeline

- `pnpm build` runs `next build --webpack && node scripts/postbuild.ts`.
- `scripts/postbuild.ts` flattens Next.js 16 RSC segment folders, verifies no unprefixed `/_next/` URLs exist, builds the Pagefind index into `out/pagefind/`, and enforces the 19,000 output-file cap.
- `scripts/check-budget.ts` enforces the 220 KB gzip first-load JS budget on every exported HTML page.
