# Visual Research Lab and replay VFX

Replay Studio samples VFX cues on the same recording clock as character and
ball animation. The standard renderer draws particles, beams, trails and
indexed meshes from original effect definitions. The replay supplies
authoritative actor and ball positions. Historical attachment samples use the
same recording when a particle detaches or a trail spans prior frames.

Use **Player settings** to choose a prepared private VFX pack and set VFX quality
to Off, Low, HD or Ultra. Replays with no visual cues continue to play normally.
On narrow or touch screens the initial preference is Low. The local lab adds
template inspection, per-cue toggles, free camera, orbit camera, audio, and
statistics for rendering time, frame rate, decoded resources and object pools.

## Timing and resource support

Emission uses the authored count, delay, duration and rate. TimeScale ramps
integrate the start and end speeds over TimeScale_Duration. A cue and particle
ordinal determine repeatable sampling. Color, transparency, size and squash use
the exported keypoints and envelopes. The renderer reads original texture files
and indexed geometry through a local resource map. It reports unsupported
properties and unresolved assets, templates and attachments.

Canvas rendering has no Roblox depth buffer or native particle and material
shaders. Supported mesh resources are authorized, normalized indexed geometry
with positions, triangle indices, and optional UVs in JSON. The renderer draws
the mesh geometry and mapped color texture. Normal, metalness and roughness
maps, lighting effects, some emitter orientations, nonlinear TimeScale curves,
and script-driven effects require more adapters. Raw Roblox mesh files and
runtime emission sequences require a separate authorized source. The VFX export
contains configuration and references. Its texture and mesh binaries were
unavailable in the local VFX pack used here.

Quality limits cap active effects, particles, strip segments and mesh triangles.
Texture and geometry caches retain up to 48 MiB of decoded resources, with up to
32 tinted sprite canvases. Lab resource figures estimate these caches and omit
browser, canvas and recording overhead. The automated renderer tests verify
particle caps, pool reuse, deterministic seeking and missing-resource behavior.
A capture-wide performance benchmark with original VFX binaries remains pending.

## Private lab inputs

Prepare selected templates from the exported VFX manifest and chunks. The roots
file is a JSON array of exact exported paths with an optional children flag for
folder roots. The optional resources file maps original URIs to authorized
local files and uses the resource kinds texture and mesh.

```sh
node replays/vfx/prepare.mjs /private/export/vfx /private/prepared-vfx --roots /private/roots.json
node replays/vfx/serve-lab.mjs /private/scene /private/animation-pack /private/prepared-vfx
```

A scene directory contains a Replay Studio recording in recording.json plus a
scene.json with the name, source note, actor ID for template inspection, and
optional audio cues. Audio filenames resolve inside the scene's audio folder.
The server binds to 127.0.0.1 and serves indexed private files at the lab URL it
prints. The prepared Side Step Dribble scene uses a v480 capture, recovered R6
clip, and matching audio aligned to the observed input. The original ball clip
and a verified matching VFX cue are unavailable. Template inspection is a
separate preview on the capture clock.

## Existing browser suite failures

The same 29 failures reproduced before and during this work in installed Chrome.
The other 42 cases passed.

| Cases | Cause observed in the test |
| ---: | --- |
| 20 | Quick Jump tests still expect Field Lab results. Current site navigation removes Field Lab links. |
| 2 | First-visit Replay Studio tutorial intercepts Quick Jump clicks. |
| 2 | Replay camera tests address a control inside closed Player settings. |
| 1 | First-visit tutorial also intercepts the goal-marker click. |
| 1 | Announcement archive test expects an older BL:R OG heading in the current filtered result. |
| 2 | Nagi tests wait for the old Mathematical steering path control. |
| 1 | Mobile overflow assertion reads the left button before its enabled state updates. |
