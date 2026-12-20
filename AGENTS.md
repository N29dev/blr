# Working on BL:R Hub

Read [project context](PROJECT_CONTEXT.md), [tasks](TASKS.md) and [decisions](DECISIONS.md) before choosing work. Follow the user's current scope. A task listed as ready has no running session implied.

- Start from current main for new work. Use codex/<topic> or gemini/<topic>. Check pending changes before editing shared files. Keep one writer per file at a time.
- For an audit, return findings in the session. For implementation, keep the diff focused, record checks and remaining uncertainties, and submit for review. Leave merging and publishing to the maintainer unless explicitly requested.
- Keep private research, raw game code, assets without redistribution approval, credentials and player records out of public changes, logs and PR descriptions.
- Trace the visible page through its renderer and data sources before editing. Check the exact variant, input and state. Keep player text short and specific.
- For wiki edits run Node 22 with `node --test wiki/content.test.mjs` and `node --check wiki/app.mjs`. See .github/workflows/site-qa.yml for broader checks. For visual edits verify desktop and narrow mobile layouts, keyboard navigation and reduced motion. Report skipped checks.
