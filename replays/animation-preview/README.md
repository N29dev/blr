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
usual path. The preview prefers v481, checks imported research by asset ID,
and uses existing references as its final fallback.
An ID with no keyframes in either source stays unavailable.

```sh
node --test replays/motion.test.mjs replays/animation-preview/preview.test.mjs
BLR_ANIMATION_TEST_PACK=/path/to/private-pack node --test replays/animation-preview/preview.test.mjs
```

## Merge research and build coverage

Pass `--research` once per motion export. The importer accepts the version-1
`clips` array and the BLR-Lab `clips` object keyed by asset ID. The compiler
checks clip IDs, timelines and pose metadata before selecting a candidate.
Use the highest-preference research export first. Valid v481 exports take
precedence over research clips, and research takes precedence over the existing
reference fallback. An empty or invalid candidate cannot supersede a valid
one. The pack catalogue records source checksums, rejected entries, and
conflicting timelines. Historical Roblox asset URLs are checked against their
numeric IDs without contacting Roblox.

```sh
node replays/animation-preview/library.mjs /path/to/Library/export-version /path/to/new-private-pack \
  --research /path/to/first-motion-export.json \
  --research /path/to/second-motion-export.json \
  --coverage /path/to/BLR-Lab/database
```

Coverage uses the research database's `public/styles.json`,
`public/abilities.json`, and `media/ability_visualization_assets.json`.
The local report links each documented animation ID to its availability in
the merged pack. The research snapshot determines which ability-to-asset
bindings are known. Styles without listed abilities and abilities without any
documented ID remain visible in the report. From the preview, open **Animation
coverage** for the report or its JSON download.

Select **Side by side** and choose a second clip to compare elapsed time.
Each pane shows its own duration and current clip time against the shared
timeline. Playback speed and master looping apply to both panes.

## Replay playback interface

`playback.mjs` uses seconds and has no UI, asset fetches, or effect dispatch.
Compile a clip with `ReplayMotion.compileSequence` before placing it on the
timeline. Give each occurrence a unique track ID and use a distinct target
for each actor, ball or camera. Tracks sharing a target blend per pose channel.

```js
const timeline = createAnimationTimeline({
  tracks: [
    { id: 'move-1', target: 'actor:1', sequence: move, start: 1.2 },
    { id: 'ball-1', target: 'ball', sequence: ball, start: 1.35 }
  ],
  cues: [{ time: 1.5, kind: 'sfx', data: { id: 'release' } }]
});

const { tracks, poses } = timeline.sampleAt(replayTime);
const cues = timeline.eventsBetween(previousReplayTime, replayTime);
```

`sampleAt` returns clip-local times, weights and poses by target for any
absolute time. Track options include offsets, independent speeds, looping,
hold and fades. Tracks inherit the source loop flag unless explicitly set. `interruptTrack(track, time, fadeOut)` returns a track
definition with a scheduled stop. New markers cease at that stop while the
pose may continue through its fade. `eventsBetween` returns markers and
scheduled cues in the forward interval `(from, to]`. A seek samples pose
state directly. A replay adapter can query events for forward playback and
split the interval at a master loop boundary when needed.

```sh
BLR_ANIMATION_TEST_PACK=/path/to/new-private-pack node --test replays/motion.test.mjs replays/animation-preview/*.test.mjs
```
