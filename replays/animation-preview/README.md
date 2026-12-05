# BL:R Hub local animation preview

Use Node.js 22 or later. Pass the versioned export directory that contains
`animation_catalogue.json`, `progress.json`, and `animations/`.
The pack destination must be a new directory outside both the original Library
and the website checkout. Its parent directory must already exist.

```sh
node replays/animation-preview/library.mjs /path/to/Library/export-version /path/to/private-pack
node replays/animation-preview/serve.mjs /path/to/private-pack
```

Open [the local preview](http://127.0.0.1:8765/). Search by catalogue name
or asset ID, filter by rig, and select a clip to load it. The four named
animations have shortcuts above the search results. Drag the timeline or enter
an exact time in seconds. Choose a second animation of the same rig type to
blend its shared pose channels. Both clips sample the same elapsed time. A
shorter clip holds its last pose. Marker buttons seek to their original times.

The validator reconciles the catalogue, progress and filenames before storing
each clip as independently compressed JSON. The pack retains byte-identical
v481 payloads, including original numeric precision, pose trees, weights, frame
names, markers, easing, loop flags and priority. The browser receives only the
catalogue until a clip is selected. It keeps a bounded in-memory cache and
deduplicates concurrent requests by asset ID. The server listens on IPv4
loopback and serves only the preview and indexed animation files. Keep the
pack local while redistribution permission is pending.

Rig labels come from exported pose paths. An entry can show multiple rig labels
when its hierarchy contains multiple kinds of channels. The R6 preview uses the
standard rig from Replay Studio. Ball, camera, and custom entries show local
channel transforms. Complete scene playback needs the original bind offsets,
geometry and camera setup, which the animation exports do not contain.
The browser sampler preserves exact exported CFrames at key times, interpolates
between them locally, and uses channel weights and clip priority for blending.
Roblox runtime parity for nonlinear easing has not been established.
[Roblox PoseEasingStyle reference](https://create.roblox.com/docs/reference/engine/enums/PoseEasingStyle)

The current Replay Studio loader still reads the existing references at its
usual path. The preview prefers v481 and uses an existing reference only when
the asset ID matches an unavailable export or appears only in the existing set.
An ID with no keyframes in either source stays unavailable.

```sh
node --test replays/motion.test.mjs replays/animation-preview/preview.test.mjs
BLR_ANIMATION_TEST_PACK=/path/to/private-pack node --test replays/animation-preview/preview.test.mjs
```
