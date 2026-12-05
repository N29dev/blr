# Recorded animation tracks

Replay Studio accepts an optional `animationTracks` object on a standalone
recording or its metadata. For chunked recordings, put the same object in
`metadata.json` under `animationTracks` or save it as `animation-tracks.json`
alongside the chunks. Use one source per recording. The extension shares the
original replay frame clock in seconds.

```json
{
  "version": 1,
  "events": [
    {
      "type": "play", "t": 4.23, "trackId": "move-1", "target": "actor",
      "actorId": "12", "animationId": "123",
      "position": 0, "speed": 1.25, "weight": 1, "priority": "Action", "loop": false
    },
    {
      "type": "update", "t": 4.55, "trackId": "move-1",
      "position": 0.4, "speed": 0, "weight": 0.8, "priority": "Action", "loop": false
    },
    { "type": "stop", "t": 4.75, "trackId": "move-1", "fadeOut": 0.1 }
  ]
}
```

- `t` is absolute recording time and `position` is the clip-local time in seconds
  at that event. `speed` is signed, with zero holding the clip at its current
  position. `weight` ranges from zero to one. The priority names are
  `Core`, `Idle`, `Movement`, `Action`, `Action2`, `Action3`, and `Action4`.
- Give each simultaneous track a distinct recording-local `trackId`. A play
  starts a new occurrence on that ID. An update supplies a full playback
  snapshot for an active occurrence. A stop ends that occurrence immediately
  unless a fade-out in seconds is provided. Same-time events follow file order.
- `actorId` is the session-local ID as recorded in frame players. The viewer
  keeps that binding even when the display roster reconciles reconnects.
  `ball` and `camera` are also valid targets and use the shared timeline for
  future consumers. The current render integration poses the standard R6 rig
  and the animated R6 outfit.
- In Replay Studio, select an animated avatar mode and use **Choose private
  animation pack** in Player settings. Select the prepared pack folder
  containing `catalogue.json` and `clips/`. The browser reads indexed clips
  by ID on demand from those files. It also uses the 36 existing built-in
  references. Both R6 views receive the same sampled poses.
- A seek evaluates the timeline at the new absolute time. Viewer speed controls
  how quickly the replay clock advances, while track speed stays relative to
  that clock. Match switching selects a separate event index. An older
  recording, unknown extension version, or unresolved clip continues to use
  the existing movement inference where needed.

## Ball presentation

A ball play event can carry a binding alongside its playback state. The
binding identifies the original clip channel and the anchor in the replay.

```json
{
  "type": "play", "t": 4.23, "target": "ball", "trackId": "ball-1",
  "animationId": "123", "position": 0, "speed": 1, "weight": 1,
  "priority": "Action", "loop": false, "fadeIn": 0.08,
  "binding": {
    "anchor": { "target": "actor", "actorId": "12", "part": "Right Leg" },
    "posePath": ["RootPart", "Ball"]
  }
}
```

Use a recording-local actor ID and an R6 part name. Omit the anchor's optional
`localCFrame` to use that part's origin. A `{"target":"ball"}` anchor uses the
recorded ball transform. Each joint applies `C0 × pose × inverse(C1)` after its
parent transform. Supply the original `c0` and `c1` when the rig needs bind
offsets. Use an ordered `joints` array of `{posePath,c0,c1}` objects in place of
a single path for a multi-joint binding. Transform arrays carry XYZ followed by
the nine row-major rotation entries.

The viewer draws the center at the existing recorded ball position. While
the ball is held or anchored, valid bound tracks can contribute rotation on
the same clock as the character. Attachment state changes and authored fades
mix the orientation over replay time. A free ball uses the recorded physics
presentation. Missing frames, clips, pose channels and unbound tracks leave the
recorded ball presentation in control. The computed attachment transform is
available to downstream renderers while the ball center stays on its
recorded trajectory.

## Visual effect cues

An optional `cues` array inside `animationTracks` can schedule original effects
on the same match clock. A cue carries a unique `id`, `kind: "vfx"`, exact
`effectId`, start `time`, and positive `duration`. It can include an attachment
`anchor`, a local `offset` CFrame, and an authored integer `seed`. Lifetimes
use the half-open interval from the start through the frame before the end.

```js
const vfx = createVfxPlayback({
  timeline: schedule,
  resolveEffect: id => originals.get(id),
  resolveAnchor: (anchor, time) => scene.resolveAnchor(anchor, time),
  checkDependencies: definition => scene.unresolvedResources(definition)
});
const { effects, unavailable } = vfx.sampleAt(replayTime);
```

The resolver returns an exact `{id, definition}` record from an authorized
original library. A renderer can use the elapsed cue time, attachment transform
and optional seed for deterministic playback on seek. The sampler reports
missing originals, unresolved attachments and missing dependencies. Replay
Studio currently loads the cue schedule. Drawing VFX requires a renderer for
the exported classes and their original dependencies.

## Experimental sparse recorder capture

The separate `ReplayRecorder_v24_Experimental.lua` leaves the v0.23
recorder unchanged. Its optional visual sampler observes permitted actor
animation tracks from the ability, awakening and chemical-reaction folders
at up to 10 Hz. It excludes basic movement and the existing common action
references. It emits only play, substantial playback state changes, and
observed stops; it does not record input presses, individual joints, or
continuous pose samples. Events travel with the existing frame chunks so
completed chunk files retain their visual data even after an interrupted
recording. The importer validates and moves them into the usual version-1
animation extension. Do not combine these events with a separate sidecar.

The 80,000-event ceiling reserves room for active track stops; the provisional
per-actor limit is eight simultaneous newly observed tracks. Dropped counts
are diagnostics, not precise counts of distinct lost animations. Polling
can miss tracks shorter than the sampling interval or very rapid restarts.
Observed stops use zero fade unless the actual fade is known. No camera,
ball-track or VFX runtime capture is added in this experiment. The original
60 Hz sampling path remains independent. These choices need profiling in an
authorized test environment before release; disable VISUAL_TRACKS to
compare against baseline. The v0.23 recorder remains the recommended version.

## Experimental stationary VFX observation

The v0.24 experimental adapter now optionally checks direct children of
workspace.Debris at 10 Hz. A world part or model with a PrimaryPart must
uniquely match the name, class, bounded child hierarchy and drawable asset
references of a root within the first two Assets.Vfx template levels.
The cue ID is the exact template path, used as the default ID by prepare.mjs.
Only complete stationary instance lifetimes become world-space cues. Moving,
ambiguous, incomplete, oversized and unsupported instances do not receive
invented effects. Start and stop observations are stored in existing chunks,
and the importer converts them into the same cue timeline as other VFX.
The world transform is sampled at first observation; timing precision is
limited to the polling interval and client replication. A matching structure
does not prove that a particular Emit call ran or that runtime properties
equal the static template; the resulting visual is an approximation.
No particle samples, new networking, texture bytes or mesh bytes are recorded.
The cap is 20,000 observations with reserved stop capacity and 64 active
instances; VFX_CAPTURE=false disables the feature. Only the experimental
adapter changes. This is untested in Roblox. A private prepared pack with
matching IDs and permitted resources is required for actual rendering.

### Capture schema 2

The experimental sampler indexes transform-bearing templates up to eight
levels below Assets.Vfx, using the full bounded structural signature with
the root name omitted. Exact named matches take precedence; renamed matches
require uniqueness. It checks nested Debris objects and effect-bearing
descendants of observed R6 body parts, up to 256 visited nodes per poll.
Attached cues store actor ID, body part and constant local transform; world
cues use constant world transforms. Changes beyond the transform tolerance
are discarded rather than guessed. This does not capture free-moving
effects, direct Emit calls, arbitrary emitter property animation, or exact
original seeds. Metadata reports template count, match categories and up to
40 distinct short unmatched/ambiguous/moving examples. Only effect names and
classes are included in examples. No additional asset bytes are saved.
The polling limits and runtime behavior still need in-game verification.
