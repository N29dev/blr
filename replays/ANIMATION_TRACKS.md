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
