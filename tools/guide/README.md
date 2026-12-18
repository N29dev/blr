# Ask BL:R

From repository root run `node tools/guide/build.mjs && node tools/guide/test.mjs` (Node 24) after guide data changes. Publish ai/guide.json together with the updated Worker. Site files are static. The chat reads local records before deciding whether to ask for a short explanation. Only the current question (with resolved topic names for short follow-ups) leaves the browser. The last 12 turns persist in local storage.

Deploy worker.mjs as the entry module of blr-guide with ai/search.mjs as search.mjs and a records.mjs module containing "export default " followed by ai/guide.json. Bind Workers AI as AI, D1 blr-guide-limits as DB (schema.sql for new databases only), and a rate limiter named LIMIT (8 per 60 seconds, namespace 712091). Enable workers.dev. No R2 or external provider. POST /ask accepts JSON with a q field from https://blr.n29.kz.

D1 holds a daily IP hash and count, plus a daily hash of each answered question and its source excerpts with generated answer. Old rows are purged on successful new generations. Cache hits skip daily generation limits. Failed AI calls count as attempts. There is no individual daily generation cap; the shared 450 daily attempts cap and 8-per-minute anti-spam limiter remain. The shared cap is independent of the account-wide Neuron quota. Keep Workers Free for hard provider cutoff. The wiki remains available on errors.

Catalog totals and rarity lists are computed locally from the wiki roster (the bundled guide is a fallback). Base and NEL styles share one record. Flow availability uses the wiki flag only. Free-text retrieval matches keywords against guide descriptions and labels the results as related entries. The guide snapshot and Worker still need rebuilding for updated descriptions, kits and NEL data.

## Retrieval

The browser and Worker use the same inverted index, football vocabulary and offline MiniLM word neighbors. Neighbor terms provide weaker evidence than direct matches. Rank by term rarity, matches across terms, phrases and title fields. When there is a named style, look for supporting moves from that kit. The server independently selects up to four records, prefers complete evidence lines and branch-specific conditions, and limits context to about 3,000 characters. Local wiki lookups and direct NEL results skip generation. Generated responses use Gemma 4 26B (reasoning disabled), are cached against normalized question, source excerpts, model/prompt version and UTC date, and must finish normally. Direct numeric answers and comparable v483 M1 measurements use no inference.

To refresh word neighbors, run tools/guide/semantic.mjs with Node 24 and @huggingface/transformers 3.8.1 installed in the build environment. The build uses Xenova/all-MiniLM-L6-v2 (q8) and can load a local copy via MODEL_DIR. Publish ai/related.mjs as related.mjs in the Worker alongside the other modules. No model or runtime dependency is shipped to browsers. Run node tools/guide/test.mjs before publishing. Word neighbors cannot resolve every paraphrase. Check answers against the displayed wiki sources.

## Player moveset

The guide build uses the existing reviewed client catalog and selected review notes. It emits structured branches, configured statistics, explicit provenance and deep-link IDs shared with the simplified style pages. The legacy interactive simulations, manually tested values and history remain behind an expandable research section. The generated record is not a new live-game verification; missing parameters remain unknown. Update the underlying reviewed catalog before rebuilding the guide. The 450 global daily cap and 8-per-minute per-IP anti-spam limit remain, with no individual daily cap; no paid provider or plan is required.
