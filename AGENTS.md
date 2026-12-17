# AGENTS.md (`oriz-dev-tools`)

Browser-only developer tools app for `oriz.in/dev-tools/` (Next.js 16 static export on Cloudflare Workers static assets).

## Location

- Submodule of the `oriz-apps` umbrella at `apps/oriz-dev-tools/` (workspace path
  `C:/ws/repos/own/public/oriz-apps/apps/oriz-dev-tools`).
- Commit and push here first, then bump the pointer in `oriz-apps`.
- No relative paths reach outside this repo. Kit packages come from `vendor/*.tgz`. To refresh them,
  copy new tarballs from `C:/ws/repos/own/public/oriz-kit/.tarballs` (that is `../../../oriz-misc/subs/oriz-kit/.tarballs` from here).

## Rules

- Keep every core tool 100% client-side with zero server uploads.
- Optional AI features use `@chirag127/oz-ai` and `<AiAssist>` from `@chirag127/ai-settings` (no AI server, no ads near AI output).
- Keep `basePath: '/dev-tools'` in `next.config.mjs` and `assets.base_path: '/dev-tools'` in `wrangler.jsonc` identical.
- Assets-only Worker: never add a `main` script or `run_worker_first`.
- Run `pnpm check`, `pnpm build`, `pnpm check:budget` and `pnpm test:e2e` before pushing.
- See `okf/index.md` for architecture, commands and decisions.
