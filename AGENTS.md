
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


<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
