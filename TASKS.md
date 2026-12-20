# Collaboration queue

These are proposed assignments. Start each in a separate session. Use the task ID in the handoff. Check for existing work before starting.

| ID | Owner | State | Scope |
| --- | --- | --- | --- |
| W01 | Gemini Neon | Ready | Read-only Isagi pilot audit |
| W02 | Gemini Helium | Ready | Read-only style and flow inventory, excluding Isagi |
| C01 | Codex | Waiting for W01 | Independently verify findings and prepare a focused correction if needed |

## W01

Trace /styles/isagi/ through the renderer and data. Check for unused moves, duplicate labels with different conditions, variant mix-ups and leftover internal text. If authorized reference material is attached, compare against its relevant version. Otherwise flag gameplay claims as unresolved. Do not edit files.

Return the site commit and a short table with visible claim, evidence, confidence and suggested player wording. Separate confirmed errors from open questions. Keep private references in the private session. A clean audit is a valid result.

## W02

Enumerate style and flow routes and compare them with the displayed directories. Group missing or duplicate links, placeholder descriptions and internal labels by cause. Return counts, affected routes and one example per issue. Preserve intentional aliases and separate variants. Do not edit files.

## C01

Reproduce W01 against current main. Check the original evidence independently. Correct confirmed issues only, add a regression check where useful and report the tested routes. Review the pilot before expanding to other styles.
