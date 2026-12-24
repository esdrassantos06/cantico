
## Shell Efficiency Rules

- NEVER run recursive searches inside node_modules, dist, build,
  coverage, .git or generated directories.
- NEVER use cd to enter node_modules.
- NEVER inspect dependency source code unless explicitly required.
- NEVER use unrestricted find, grep, rg or ls across the project.
- Prefer targeted searches.
- Use package.json and lockfiles to inspect dependencies.
- Use rg with explicit exclusions:

  rg "pattern" . \
    -g '!node_modules/**' \
    -g '!dist/**' \
    -g '!build/**' \
    -g '!coverage/**' \
    -g '!.git/**'

- Use git status --short instead of listing the entire repository.
- Keep command output concise.
- Never dump entire files when a targeted range is sufficient.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
