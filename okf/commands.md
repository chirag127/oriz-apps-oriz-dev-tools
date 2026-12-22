---
type: Reference
title: "Commands"
description: "Build, lint, test, budget, preview and deploy commands for oriz-dev-tools."
tags: [commands, ci]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
---

# Commands

| Job | Command | Healthy output |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | `Done in ...` |
| Typecheck | `pnpm typecheck` | exit 0, no output |
| Lint | `pnpm lint` | `Checked N files ... No fixes applied.` |
| Unit tests | `pnpm test` | `Test Files  N passed (N)` |
| Build | `pnpm build` | `postbuild: ... output files (limit 19000)` |
| JS budget | `pnpm check:budget` | `Budget OK (limit 220 KB gzip per page, N pages)` |
| E2E + axe | `pnpm test:e2e` | `N passed` |
| Preview | `pnpm preview` | `Serving ... at http://127.0.0.1:4324/dev-tools/` |
| Deploy | `pnpm deploy` | workers.dev preview URL |
