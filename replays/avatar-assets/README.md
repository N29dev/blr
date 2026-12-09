# Replay avatar asset library

The replay renderer checks this same-origin catalog before using the existing Roblox asset API. The catalog is initially empty. It is maintained by the site owner, not by uploads or arbitrary replay files.

Store only assets that the site is authorized to retain and redistribute. Do not import private, restricted or revoked assets; a 403 is not permission to copy an asset. Remove entries and bytes when redistribution permission ends.

For each approved asset:
- Save the original permitted bytes under `assets/<sha256>.<extension>`. Supported extensions: bin, mesh, rbxm, png, jpg, webp.
- Register the exact HTTPS asset-delivery URL (including representation or version parameters, when applicable) or unsigned CDN URL, format header (empty if none), and relative file path in `manifest.json`.
- Reuse the same file for identical bytes. Do not include credentials, cookies, signed CDN links or private account information.
- For v2 asset-delivery requests, the loader returns a local location for a verified existing library entry. Other requests are served as raw bytes. Missing entries continue through the existing API.
- Use R2 or another authorized object store with the same public origin if the library outgrows static site hosting. This commit does not provision storage or automatically download assets.

The recorded appearance timeline and the full historical outfit reconstruction are separate features. Replay files retain IDs and appearance changes, not copies of mesh or texture bytes.
