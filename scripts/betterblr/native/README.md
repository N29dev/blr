# BetterBLR Native Integration Kit

Reference: BLR v484, QA preview v0.2.27. Original helper modules; not a patch of the live game.

## Install
1. Create ReplicatedStorage.ClientModules.BetterBLR as a Folder. Copy only the selected Lua files into ModuleScripts with their basename.
2. Connect the listed hook to the native controller (adapter names mean your existing code). Register validated preference defaults using the existing SettingsService; never add a separate remote.
3. Own all handles in the controller lifetime, release them on teardown. Keep real server permission checks. Test each proposal independently before merging.

## Module map
| Module | Purpose |
| --- | --- |
| CutsceneVFXPolicy | Per-play visual clone preparation |
| ReductionSwitch | Existing three-state settings control |
| TeamPresentation | Local kit resolver and clothing application |
| PerformanceStats | One-second HUD while enabled |
| PresentationQoL | Post FX, cursor/menu layer, dock helpers |
| TeamChat | Native channel tabs / roster role prefix |
| PassAwareness | Accepted pass request pulse |
| CreatorPreviewOptions | Preview-only validators and per-MVP store |
| TrainingViews | Display policy, pure-solver registry and path renderer |

## Code patches

### Settings: bind 0 / 50 / 100
**Where:** ReplicatedStorage.Controllers.UIController.Settings · KnitStart / SetValues

Add CutsceneFXReduction (default 0; allowed values 0, 50, 100) to SettingsService validation before wiring persistence. In Studio create the three-state row with its TextLabel, track and GuiButton knob. Bind once after SettingsData arrives; retain the binding in the controller lifetime.

```lua
local RS = game:GetService("ReplicatedStorage")
local Switch = require(RS.ClientModules.BetterBLR.ReductionSwitch)

-- row.Label / Track / Knob: your native row references.
local function valid(n)
    return n == 0 or n == 50 or n == 100
end
local initial = self.SettingsData.CutsceneFXReduction
local binding = Switch.Bind(row.Label, row.Track, row.Knob,
    valid(initial) and initial or 0, function(value)
        self.SettingsData.CutsceneFXReduction = value
        self.SettingsService.Setting:Fire("CutsceneFXReduction", value)
        return true
    end)

-- On SetValues / profile refresh:
local current = self.SettingsData.CutsceneFXReduction
binding.Set(valid(current) and current or 0)
-- On controller/row cleanup: binding.Destroy()
```

**Verify:** Cycle all three positions, reopen Settings, confirm persistence after rejoin and no second click binding.

### Cutscene: one context per playback
**Where:** CutsceneUtils.PlayCutscene and direct Moon playback callers

Preserve the native clone/streaming sequence. The snippet is inserted immediately after the visual clone is created, before the animation resolver begins. Pass the same context to late, cutscene-only clones. Use the known VFX hierarchy (not the whole map or gameplay assets).

```lua
local RS = game:GetService("ReplicatedStorage")
local Policy = require(RS.ClientModules.BetterBLR.CutsceneVFXPolicy)

-- settings: existing validated client preference snapshot.
local reduction = settings.CutsceneFXReduction
if reduction ~= 0 and reduction ~= 50 and reduction ~= 100 then
    reduction = 0
end
local context = Policy.New(reduction)

-- Right after native visual clone; BEFORE Moon playback:
context:PrepareClone(visualClone)

-- In the existing late VFX clone factory, pass context explicitly:
context:PrepareClone(lateVisualClone)

-- Optional visual leaf fast path in the existing emitter dispatcher:
-- if context:SkipVisualLeaf(visualKind) then
--     return existingCompletedResult() -- preserve native promise contract
-- end
```

**Verify:** Snuffy and two other awakenings at 0/50/100; verify animations, dialogue, camera, timing and cleanup. Never alter original assets.

### Resolve appearance once per team update
**Where:** Native human / AI character appearance renderer, scoreboard and possession ring

Add DefaultJerseys (false), Home and Away choices (nil = original). Validate the Side/Index pair against TeamJerseys in the settings service. Reuse the same resolver on preference change, native kit change, character re-render and AI GK spawn. Keep native uniform/awakening rules in control.

```lua
local RS = game:GetService("ReplicatedStorage")
local Presentation = require(RS.ClientModules.BetterBLR.TeamPresentation)
local TeamJerseys = require(RS.Shared.TeamJerseys)
local TeamColors = require(RS.Shared.TeamColors)

-- actualSide and matchKitIndex come from the original renderer.
local style = Presentation.Resolve(actualSide, matchKitIndex, {
    DefaultJerseys = settings.DefaultJerseys,
    Home = settings.HomeJersey,
    Away = settings.AwayJersey,
}, TeamJerseys, TeamColors)

if style then
    Presentation.ApplyClothing(character, style)
    -- These are adapter calls to the existing renderers, not new APIs:
    renderScoreboardStyle(style.ActualSide, style.Color, style.Gradient, style.Logo)
    renderPossessionRing(style.ActualSide, style.Color)
end
-- Original/restore: clear choices, re-run the original renderer.
```

**Verify:** Choose a kit from the opposite registry, switch teams, respawn and restore Original. Score/team identity must never change; preserve awakening clothing precedence.

### FPS, network latency and server region
**Where:** Settings.KnitStart and the existing HUD lifecycle

Add PerformanceStats (false) to SettingsService. Create the small TextLabel in the native HUD. Bind it once after the HUD exists and call SetEnabled whenever that setting changes. The displayed network latency is one-way; use the native RTT measurement if you prefer the same number as Roblox's performance overlay.

```lua
local RS = game:GetService("ReplicatedStorage")
local StatsHUD = require(RS.ClientModules.BetterBLR.PerformanceStats)

-- statsLabel: native HUD TextLabel; keep this handle on the controller.
local hud = StatsHUD.Bind(statsLabel)
hud.SetEnabled(settings.PerformanceStats == true)

-- When the existing Settings value changes:
hud.SetEnabled(settings.PerformanceStats == true)
-- On HUD/controller destruction: hud.Destroy()
```

**Verify:** Confirm 1-second updates only while visible, immediate update on enable, no pending timer after disable/destroy.

### Reduce only Bloom and SunRays
**Where:** Existing lighting configuration application / Settings change handler

Add ReducedPostFX (false). Reapply the current native lighting configuration whenever the preference or map changes. Pass the original config's enabled values (not the already-modified property). No new watchers or per-frame checks.

```lua
local RS = game:GetService("ReplicatedStorage")
local QoL = require(RS.ClientModules.BetterBLR.PresentationQoL)

-- Inside native ApplyLighting after each effect's config is selected:
-- effect and config.Enabled are the original renderer's values.
if not QoL.ApplyPostFX(effect, config.Enabled, settings.ReducedPostFX) then
    effect.Enabled = config.Enabled -- unchanged native branch
end

-- When ReducedPostFX changes, invoke the same ApplyLighting with
-- the CURRENT map config. Do not cache an outdated map's values.
```

**Verify:** Turn it off/on across map changes. Effects originally disabled stay disabled, and gameplay indicators/camera effects remain unchanged.

### Fix the cursor drawing behind menus
**Where:** Native cursor ScreenGui / UI layer constants

In Studio put the existing cursor in a dedicated ScreenGui that is always enabled, update the original cursor renderer's reference once, and keep cursor visuals non-interactive. Choose a DisplayOrder greater than the registered menu orders; do not raise Misc or every GUI.

```lua
local RS = game:GetService("ReplicatedStorage")
local QoL = require(RS.ClientModules.BetterBLR.PresentationQoL)

-- cursorGui: dedicated native UI. Define these in the layer registry:
local MENU_TOP = 200
local CURSOR_LAYER = MENU_TOP + 1
QoL.SetCursorLayer(cursorGui, CURSOR_LAYER)

-- Keep the game's existing cursor movement, shape and animation.
-- If another UI needs a higher layer, update the shared layer registry.
```

**Verify:** Mouse is visible above Settings, League, NEL, Shop and quests. Hit targets and native cursor animations are unchanged.

### Prevent modal/camera input getting stuck
**Where:** Native menu Open/Close lifecycle and central input controller

Bind the existing visible close button to Modal while its fullscreen menu is active. The central input controller (not each window) should own CameraToggle/shift lock restoration. Call the native menu-stack update after the menu's visibility changes; keep nested windows in the stack.

```lua
local QoL = require(game.ReplicatedStorage.ClientModules.BetterBLR.PresentationQoL)

-- In the existing open handler, after the screen is enabled:
QoL.SetMenuModal(closeButton, true)
-- ADAPTER: updateNativeMenuStack(menuId, true)

-- Every close route, including close button / gear / menu switch:
QoL.SetMenuModal(closeButton, false)
-- ADAPTER: updateNativeMenuStack(menuId, false)
-- Central controller restores movement/camera only when stack is empty.
```

**Verify:** Open/close each menu by every route, including nested menus and emote wheel. Camera and rotation return to normal, even while another modal is open.

### Settings dock and gear selected state
**Where:** Settings / Topbar open-close callbacks

Add DockSettings (false); use existing Settings frame and native icon state. Choose center/dock UDim2 positions in the native responsive layout. Bind one handle for the Settings controller lifetime.

```lua
local QoL = require(game.ReplicatedStorage.ClientModules.BetterBLR.PresentationQoL)
local dock = QoL.BindDock(settingsFrame)

-- In the native open handler or when the preference changes:
local target = settings.DockSettings and dockPosition or centerPosition
dock.Place(target, settings.DockSettings == true)

-- In ALL native close routes:
dock.Cancel()
-- ADAPTER: deselectSettingsIcon() -- existing Topbar callback, guard re-entry
-- On frame/controller destruction:
-- dock.Destroy()
```

**Verify:** Settings opens centered or docked, gear deselects when closing externally, rapid reopening cancels the previous tween. Test narrow/mobile layouts.

### Team tabs and position labels
**Where:** TextChatService channel configuration / existing ChatWindow callback

Add TeamChatTabs and TeamChatPositions booleans if these are optional preferences. v484 uses OnIncomingMessage for existing tags; keep that callback unchanged. If OnChatWindowAdded already exists, call AddPosition inside it after the original prefix decoration. Do not replace an existing handler.

```lua
local RS = game:GetService("ReplicatedStorage")
local TextChatService = game:GetService("TextChatService")
local TeamChat = require(RS.ClientModules.BetterBLR.TeamChat)

TeamChat.EnableTabs(settings.TeamChatTabs == true)

-- Add to your *existing* OnChatWindowAdded callback:
-- message = incoming TextChatMessage
-- properties = existing derived properties, or nil
if settings.TeamChatPositions then
    properties = TeamChat.AddPosition(message, properties)
end
return properties
```

**Verify:** Only actual home/away team-channel message prefixes get a roster role. General chat, filtering, other titles/tags and message delivery remain unchanged.

### Highlight friendly targets after accepted pass input
**Where:** Native accepted Pass request handler / Effects.Pass confirmation

Add PassAwareness (false). Keep the native cooldown/permission check; let the existing roster controller supply eligible friendly character models and friendly AI GK. Supply invalidation signals only from the active character/roster lifecycle.

```lua
local Pulse = require(game.ReplicatedStorage.ClientModules.BetterBLR.PassAwareness)

-- Bind once in native client controller:
local pulse = Pulse.New(workspace, function()
    return settings.PassAwareness == true
        and hasPossession() and isPlayingTeam()
end)

-- In the existing accepted LOCAL pass-request confirmation only:
pulse.Show(getEligibleFriendlyModels(), {
    possessionChanged, teamChanged, characterRemoving, rosterChanged,
})
-- All four functions/signals above are native roster/character adapters.

-- Disable, match end, close: pulse.Clear()
-- Controller teardown: pulse.Destroy()
```

**Verify:** No pulse for a rejected request or another player's input. Only friendly targets; no through-wall highlight. Ends on possession loss, roster/team change or after 1.5 s.

### MVP setup: username/outfit, jersey, custom score
**Where:** UIController.CCPanel.RenderMVPPreviewSetup → Packs.PreviewMVP

Keep the current CC/private mode permission gate and native AddTextInput/AddButton rows. Initialize a store once in the panel. Each UI callback updates the selected MVP configuration. Extend the existing Packs.PreviewMVP call signature to accept the options table (it is not an existing third parameter).

```lua
local Options = require(game.ReplicatedStorage.ClientModules.BetterBLR.CreatorPreviewOptions)
-- In CCPanel init:
self.PreviewOptions = Options.NewStore()

-- In RenderMVPPreviewSetup(mvpId), after native CC permission check:
local opts = self.PreviewOptions.Get(mvpId)
self:AddTextInput("MVPMainOutfit", "Main outfit ID", "", function(text)
    opts.Actors.Main = Options.Actor("outfit", text)
end)
-- For username mode: Options.Actor("username", text)
-- Jersey picker supplies lookupKit(side, index) from TeamJerseys.
opts.Jerseys.Main = Options.Jersey(selectedSide, selectedIndex, lookupKit)
-- Score inputs/toggle callbacks update the same options:
opts.Scoreboard = Options.Scoreboard(timingMode, seconds, scoreMode, home, away)
-- Pass opts when Run Preview is clicked, after extending preview signature.
```

**Verify:** Save settings per MVP, reopen the panel, change each actor independently, reject invalid IDs or kits, and ensure public CC mode cannot invoke private preview tools.

### MVP playback: apply preview-only options
**Where:** Packs.PreviewMVP / native MVP preview actor and scoreboard renderer

Use the selected actor descriptor to choose the existing username or outfit-description loader. Apply jerseys to preview clones only. A failed avatar lookup must fall back to a dummy. Keep the native playback cue, and cancel any custom timer when the preview ends.

```lua
local Options = require(game.ReplicatedStorage.ClientModules.BetterBLR.CreatorPreviewOptions)
local Players = game:GetService("Players")

-- In preview avatar loader (never gameplay character):
local actor = opts.Actors.Main
local ok, descriptor = pcall(function()
    if actor and actor.Kind == "OutfitId" then
        return Players:GetHumanoidDescriptionFromOutfitId(tonumber(actor.Value))
    elseif actor and actor.Kind == "Username" then
        local id = Players:GetUserIdFromNameAsync(actor.Value)
        return Players:GetHumanoidDescriptionFromUserId(id)
    end
end)
-- Use descriptor only if ok and non-nil; else native default dummy.
-- Apply selected registry clothing to that preview clone afterward.

-- At preview START: showOverlay is the native PREVIEW overlay only.
local cancelCustom = Options.ScheduleCustomScoreboard(opts.Scoreboard, showOverlay)
-- At the NATIVE scoreboard cue (replace only preview cue rendering):
Options.OnNativeScoreboardCue(opts.Scoreboard, showOverlay)
-- showOverlay uses Home/Away iff ScoreMode == "custom"; otherwise native match display.
-- At preview end/cancel: cancelCustom(); hideOverlay()
```

**Verify:** Native/hidden/custom timing, score, outfits and per-actor jerseys affect only the preview; cancel before a scheduled cue. Eye Lab calibration is still experimental: use the actual actor's attachment transforms and verify on different R6 heads.

### Enable the native yellow and blue displays
**Where:** BallController prediction renderer / StylePassiveController.Passive_LandingMetavision

Add three toggles to Private+ Settings (all false, session-local). Use existing authorized Customs-owner/PSPlus server policy or Studio. Broaden rendering eligibility only; do not set Goalie or style flags. If prediction delivery is GK-only, extend the server event recipient policy ONLY for authorized training sessions.

```lua
local Views = require(game.ReplicatedStorage.ClientModules.BetterBLR.TrainingViews)

-- canTrain: existing server-authorized Private+ training eligibility.
-- nativeYellowEligible / nativeBlueEligible: original native conditions.
local showYellow = Views.ShouldRender(nativeYellowEligible,
    canTrain, privateSettings.YellowLanding)
local showBlue = Views.ShouldRender(nativeBlueEligible,
    canTrain, privateSettings.BlueMetavision)

-- Use showYellow/showBlue in the EXISTING render branches, once each.
-- On preference change, team change, permission loss or possession:
-- call the native marker/path cleanup. Do not create another passive.
```

**Verify:** Public match behavior stays unchanged; Private+ non-GK can see yellow. Blue line appears for ordinary styles and never duplicates a style's own passive. Both clean up on disable/leave.

### Ability trajectory preview: reusable pure solver registry
**Where:** AbilityController / supported Nagi shot modules and native aiming UI

Extract the existing shot calculation into a shared read-only function that returns a shot descriptor. Use the same descriptor for actual execution and preview integration. Register only supported variants (style and slot/variant ID); use native ball trajectory sampling, not copied formulas or invented values. Connect to the existing aim update at a limited rate.

```lua
local Views = require(game.ReplicatedStorage.ClientModules.BetterBLR.TrainingViews)
local registry = Views.NewRegistry()
local path = Views.NewPath(workspace.Terrain, workspace.Terrain,
    Color3.fromRGB(110,255,140))

-- ADAPTER: extract the native pure shot resolver + trajectory sampler
-- for the first supported Nagi trap shot; no animation or remote call.
registry.Register("Nagi", trapShotVariantId, function(ctx)
    local shot = resolveNagiTrapShot(ctx)
    if not shot then return nil end
    return sampleNativeBallFlight(shot)
end)

-- Existing aiming callback (only selected and authorized, max 15 Hz):
local allowed = canTrain and privateSettings.AbilityTrajectory
local points = allowed and registry.Resolve(styleId, variantId, aimContext)
path.Render(points, allowed == true)

-- On slot off, invalid state, respawn, team/permission change: path.Clear()
-- On controller removal: path.Destroy()
```

**Verify:** Recorded actual shot vs preview for supported Nagi variants at several aims. Unsupported styles show unavailable, do not fake a path. All visual updates stop when training is disabled.

## Status
These original helpers are designed for independent native integration. Adapter hooks must be connected to the devs’ actual controllers and server policies. Studio/live behavior has not been verified. The QA preview is a separate authorized Customs/Studio test tool; do not deploy it to players. No changes were made to the game itself.
