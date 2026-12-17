# BetterBLR native integration proposals

Reference: BLR v484; QA preview version 0.2.21. These are original client-side ModuleScripts for the game developers to integrate, not executor scripts or complete production patches. The preview and native modules use different integration approaches.

## Cutscene graphics

- **ReductionSwitch.lua** binds existing settings objects to a three-position control. The existing settings controller stores the preference as `CutsceneFXReduction`: 0 (red/off), 50 (yellow/balanced), 100 (green/maximum).
- **CutsceneVFXPolicy.lua** creates a context per playback, so a setting change applies to the next scene. Keep the native sliced-clone operation in `CutsceneUtils.PlayCutscene`; call `context:PrepareClone(visualClone)` before the animation begins. Direct Moon cutscene callers need the same integration hook.
- Zero reduction returns without walking any hierarchy. Other modes prepare only the owned scene clone. For late visual-only clones, use the same context from the existing creation path. Never mutate gameplay effect templates.
- If the native emitter supports a per-play context, optional visual-leaf early returns can avoid work entirely in maximum mode. Preserve completion/promise semantics and never skip parent traversal or gameplay callbacks.

## Jersey presentation

**TeamPresentation.lua** resolves a cosmetic preset using the official kit and color registries. Integrate the returned appearance in the native client character renderer, scoreboard and possession ring. Call at existing appearance/preference update points, not per frame. Original selection resolves the server kit; invalid preferences fall back. Keep authoritative team identity and scoring unchanged.

Use the same resolution for AI goalkeepers and humans; protect kit contrast and existing awakening/avatar presentation rules. The Jersey Selector remains a separate QA tool pending incorporation into BetterBLR.

## Status

Local mock tests covered switch cycling, effect selection and density, no double scaling, unchanged scenery/rig geometry, default and custom jersey resolution, invalid preference fallback and clothing updates. Roblox Studio and live integration testing are still needed; no FPS result is claimed.

Other proposals and regression checklist: [BetterBLR developer page](https://blr.n29.kz/scripts/betterblr/).
