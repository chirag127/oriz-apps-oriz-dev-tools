# AGENTS.md (`oriz-dev-tools`)

## Commands

Run in `site`; commands come from `site/package.json`.

- Install: `pnpm install`.
- dev: `pnpm run dev`.
- build: `pnpm run build`.
- typecheck: `pnpm run typecheck`.
- check: `pnpm run check`.
- lint: `pnpm run lint`.
- test: `pnpm run test`.
- check:budget: `pnpm run check:budget`.
- preview: `pnpm run preview`.

## Ownership

- This scope is `subs/oriz-apps/subs/oriz-apps-oriz-dev-tools` inside the ORIZ family.
- Repository knowledge: [okf/index.md](./okf/index.md).
- Family instructions: [oriz-site AGENTS.md](../../../../AGENTS.md).
- Workspace standards: [C:/ws/AGENTS.md](../../../../../../../../AGENTS.md).
- Parent instructions: [AGENTS.md](../../AGENTS.md).
- Parent bundle: [okf/index.md](../../okf/index.md).
- Parent instructions: [AGENTS.md](../../AGENTS.md).
- Put implementation details and review lessons in the owning repository bundle. Work in the child first, then update parent Git pointers bottom-up.
- This checkout still uses Next.js according to its manifest. That is a retained implementation, not the family's current Astro direction.

## Rules

- Keep every core tool 100% client-side with zero server uploads.
- Optional AI features use `@chirag127/oz-ai` and `<AiAssist>` from `@chirag127/ai-settings` (no AI server, no ads near AI output).
- Keep `basePath: '/dev-tools'` in `next.config.mjs` and `assets.base_path: '/dev-tools'` in `wrangler.jsonc` identical.
- Assets-only Worker: never add a `main` script or `run_worker_first`.
- Run `pnpm check`, `pnpm build`, `pnpm check:budget` and `pnpm test:e2e` before pushing.
- See `okf/index.md` for architecture, commands and decisions.
- Keep credentials out of tracked files. Preserve existing child work. Do not create CLAUDE.md or log.md.
