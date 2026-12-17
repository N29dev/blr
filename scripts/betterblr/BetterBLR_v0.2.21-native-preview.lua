-- BetterBLR v0.2.21 | Native Settings preview
-- Authorized Customs owner or Studio only. Standard client APIs.
-- No direct camera/input state writes, gameplay, remote, teleport, or HTTP changes.
-- Keep original Settings instances and callbacks; fail closed on unknown layouts.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Stats = game:GetService("Stats")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
assert(RunService:IsClient() and player, "Client required")
local function authorized()
    return RunService:IsStudio() or workspace:GetAttribute("CustomServerOwnerId") == player.UserId
end
assert(authorized(), "Authorized Customs owner or Studio required")
local pg = assert(player:WaitForChild("PlayerGui",15), "PlayerGui unavailable")
assert(authorized(), "Authorization changed")
local NAME = "BetterBLR_Preview"
local old = pg:FindFirstChild(NAME)
if old then
    local event = old:FindFirstChild("Uninstall")
    if event and event:IsA("BindableEvent") then event:Fire() end
    for _=1,20 do if not old.Parent then break end; task.wait(.05) end
    assert(not old.Parent,"Previous preview still active; rejoin before installing")
end
assert(authorized(), "Authorization changed")
local active, hudOn, sideDock = true, true, true
local all, session = {}, nil
local function connect(list, signal, fn)
    local c=signal:Connect(fn); table.insert(list,c); return c
end
local function disconnect(list)
    for _,c in ipairs(list) do c:Disconnect() end
    table.clear(list)
end
local marker=Instance.new("ScreenGui")
marker.Name=NAME;marker.ResetOnSpawn=false;marker.DisplayOrder=0;marker.Parent=pg
local stop=Instance.new("BindableEvent");stop.Name="Uninstall";stop.Parent=marker
local hud=Instance.new("TextLabel")
hud.Name="NetworkInfo";hud.BackgroundTransparency=1;hud.BorderSizePixel=0
hud.Font=Enum.Font.GothamMedium;hud.TextSize=12;hud.TextColor3=Color3.new(1,1,1)
hud.TextStrokeTransparency=.55;hud.TextXAlignment=Enum.TextXAlignment.Left
hud.Position=UDim2.fromOffset(8,3);hud.Size=UDim2.new(1,-16,0,19)
hud.Active=false;hud.Selectable=false;hud.Text="-- FPS  |  -- ms";hud.Parent=marker
local regions={FRA="Frankfurt",LHR="London",SIN="Singapore",NRT="Tokyo",IAD="Virginia",LAX="Los Angeles",SYD="Sydney",BOM="Mumbai"}
local function region()
    local v=workspace:GetAttribute("ServerRegion")
    return type(v)=="string" and v~="" and (regions[v:upper()] or v) or nil
end
local function ping()
    local ok,v=pcall(function() return player:GetNetworkPing() end)
    return ok and type(v)=="number" and v>=0 and string.format("%.0f ms",v*1000) or "-- ms"
end
-- Read the engine's existing FPS measurement. No RenderStepped connection,
-- frame history or hidden benchmarking. Only the visible HUD updates.
local serverRegion = region()
local hudTask, lastFPS, lastPing
local function stopHUD()
    if hudTask then task.cancel(hudTask); hudTask = nil end
end

local function refreshHUD()
    if not active or not hudOn then return end
    local ok, dt = pcall(function() return Stats.FrameTime end)
    lastFPS = ok and type(dt) == "number" and dt > 0 and dt < math.huge and 1/dt or nil
    lastPing = ping()
    local value = (lastFPS and string.format("%.0f FPS", lastFPS) or "-- FPS")
        .. "  |  " .. lastPing .. (serverRegion and ("  |  " .. serverRegion) or "")
    if hud.Text ~= value then hud.Text = value end
end

local function startHUD()
    if not active or not hudOn or hudTask then return end
    refreshHUD()
    hudTask = task.delay(1, function()
        hudTask = nil
        startHUD()
    end)
end

local function setHUD(on)
    hudOn = on
    hud.Visible = on
    if on then startHUD() else stopHUD() end
end

local function log(s) print("[BetterBLR] "..s) end

-- One-time Modal changes on existing full-screen menus.
-- Roblox automatically applies Modal only while the corresponding button
-- is visible. Do not watch menu visibility or change camera/shift-lock state.
local modalChanges, modalStatus = {}, {}
local closeRank = {close=0, closebutton=0, exit=1000, exitbutton=1000, back=2000, backbutton=2000}

local function restoreMenuModals()
    for _,record in ipairs(modalChanges) do
        if record.button.Parent and record.button.Modal then record.button.Modal = record.original end
    end
    table.clear(modalChanges)
end

local function setMenuModal(button)
    if not button or not button:IsA("GuiButton") then return false end
    if not button.Modal then
        modalChanges[#modalChanges+1] = {button=button, original=false}
        button.Modal = true
    end
    return true
end

local function patchMenu(name)
    local gui = pg:FindFirstChild(name)
    if not gui or not gui:IsA("ScreenGui") then
        modalStatus[name] = "Screen unavailable"
        return
    end
    local count = 0
    if name == "EmoteWheel" then
        -- v484 controller uses these four ImageButtons under Wheel.
        local wheel = gui:FindFirstChild("Wheel")
        if wheel then
            for i=1,4 do
                local button = wheel:FindFirstChild(tostring(i))
                if button and button:IsA("ImageButton") and setMenuModal(button) then count=count+1 end
            end
        end
    elseif name == "NEL" then
        -- v484 NEL controller opens these independent panels under PlayerGui.NEL.
        -- Each has its own native CloseButton; picking only the shallowest one
        -- across the whole ScreenGui can select a hidden panel.
        for _,panelName in ipairs({"TeamLeagues","Contract","SelectAcademy","NELPosition"}) do
            local panel = gui:FindFirstChild(panelName)
            if panel then
                local close = panel:FindFirstChild("CloseButton", true)
                if setMenuModal(close) then count=count+1 end
            end
        end
        -- TeamLeagues uses real tab controls, including this always available
        -- TeamHub navigation button. No new frame, click handler, or polling.
        local teamLeagues = gui:FindFirstChild("TeamLeagues")
        local bottom = teamLeagues and teamLeagues:FindFirstChild("BottomButtons")
        local list = bottom and bottom:FindFirstChild("List")
        if list and setMenuModal(list:FindFirstChild("TeamHub")) then count=count+1 end
    else
        local best, score
        for _,button in ipairs(gui:GetDescendants()) do
            local rank = closeRank[button.Name:lower()]
            if rank and button:IsA("GuiButton") then
                local depth, parent = 0, button
                while parent and parent ~= gui do depth, parent = depth+1, parent.Parent end
                rank = rank+depth
                if not score or rank < score then best, score = button, rank end
            end
        end
        if setMenuModal(best) then count=count+1 end
        if name == "Quests" then
            -- Known v484 navigation button, also used by the working v0.2.9 fallback.
            local bg = gui:FindFirstChild("BG")
            local bottom = bg and bg:FindFirstChild("BottomFrame")
            local option = bottom and bottom:FindFirstChild("Option")
            local nel = option and option:FindFirstChild("NEL")
            if nel ~= best and setMenuModal(nel) then count=count+1 end
        end
    end
    modalStatus[name] = count>0 and ("Modal ready ("..count..")") or "No known button"
    log(name .. ": " .. modalStatus[name])
end

local function applyMenuModals()
    if not active or not authorized() then return end
    for _,name in ipairs({"Quests","Shop","NelLeague","NEL","EmoteWheel"}) do
        local ok,err = pcall(patchMenu,name)
        if not ok then modalStatus[name]="Failed"; warn("[BetterBLR] "..name..": "..tostring(err)) end
    end
end


-- Native display priority only. The game's original cursor stays in Misc.
-- No clone, reparent, render callback, hiding, or per-frame property checks.
local cursorSession = nil
local cursorStatus = "Waiting for Misc.CURSOR"

local function stopCursor()
    local s = cursorSession
    cursorSession = nil
    if not s then return end
    if s.screen.Parent and s.screen.DisplayOrder == s.appliedOrder then
        s.screen.DisplayOrder = s.originalOrder
    end
    if s.cursor.Parent and s.cursor.ZIndex == s.appliedZ then
        s.cursor.ZIndex = s.originalZ
    end
end

local function mountCursor()
    if not active or not authorized() then return end
    local misc = pg:FindFirstChild("Misc")
    local cursor = misc and misc:FindFirstChild("CURSOR")
    if not misc or not misc:IsA("ScreenGui") or not cursor or not cursor:IsA("GuiObject") then
        cursorStatus = "Misc.CURSOR unavailable"
        return
    end
    if cursorSession then return end
    -- One-time comparison against the existing PlayerGui screen layers.
    local highestOrder = misc.DisplayOrder
    for _, gui in ipairs(pg:GetChildren()) do
        if gui ~= misc and gui:IsA("ScreenGui") then
            highestOrder = math.max(highestOrder, gui.DisplayOrder)
        end
    end
    local highestZ = cursor.ZIndex
    for _, object in ipairs(misc:GetDescendants()) do
        if object ~= cursor and object:IsA("GuiObject") then
            highestZ = math.max(highestZ, object.ZIndex)
        end
    end
    local s = {
        screen=misc, cursor=cursor,
        originalOrder=misc.DisplayOrder, originalZ=cursor.ZIndex,
        appliedOrder=math.min(2147483647, highestOrder+1),
        appliedZ=math.min(2147483647, highestZ+1),
    }
    cursorSession = s
    misc.DisplayOrder = s.appliedOrder
    cursor.ZIndex = s.appliedZ
    cursorStatus = "Native priority raised"
    log("Cursor: Misc.DisplayOrder " .. s.originalOrder .. " -> " .. misc.DisplayOrder
        .. "; CURSOR.ZIndex " .. s.originalZ .. " -> " .. cursor.ZIndex)
end

local function applyCursorPriority()
    local ok, err = pcall(mountCursor)
    if not ok then
        stopCursor()
        cursorStatus = "Native priority failed"
        warn("[BetterBLR] " .. cursorStatus .. ": " .. tostring(err))
    end
end


-- One native 0.18s tween per Settings opening (or enabling the dock).
-- No per-frame callbacks, resize polling or layout watchers.
local function finishMotion(s)
    local motion = s.motion
    if not motion then return end
    s.motion = nil
    motion:Cancel()
    motion:Destroy()
    if s.docked and s.outer.Parent == s.screen then s.outer.Position = s.position end
end

local function release(s)
    if not s.docked then return end
    finishMotion(s)
    s.docked = false
    local win = s.outer
    if win.Parent == s.screen then
        if win.AnchorPoint == s.anchor then win.AnchorPoint = s.savedAnchor end
        if win.Position == s.position then win.Position = s.savedPosition end
    end
end

local function animateDock(s)
    if not active or session ~= s or not authorized() or not s.docked
        or not s.screen.Enabled or s.outer.Parent ~= s.screen then return end
    finishMotion(s)
    local win = s.outer
    win.AnchorPoint = s.anchor
    local width = win.AbsoluteSize.X
    if width <= 0 then win.Position = s.position; return end
    -- Slide from just outside the left edge to the original dock position.
    win.Position = UDim2.new(0,-math.ceil(width)-12,0.5,0)
    local motion = TweenService:Create(win,TweenInfo.new(0.18,Enum.EasingStyle.Quad,Enum.EasingDirection.Out),
        {Position=s.position})
    s.motion = motion
    motion.Completed:Once(function()
        if s.motion == motion then
            s.motion = nil
            motion:Destroy()
        end
    end)
    motion:Play()
end

local function place(s)
    if not active or session ~= s or not authorized() then return end
    if not sideDock then release(s); return end
    if s.docked then return end
    local win = s.outer
    s.savedAnchor, s.savedPosition = win.AnchorPoint, win.Position
    s.anchor, s.position = Vector2.new(0,0.5), UDim2.new(0,12,0.5,0)
    s.docked = true
    win.AnchorPoint, win.Position = s.anchor, s.position
    if s.screen.Enabled then animateDock(s) end
end


-- Pass Awareness: exact native v484 pass-request confirmation, no extra key
-- listener/cooldown or remote writes. Keep the confirmed QA pulse behavior.
local passOn = true
local passStatus = "Not connected"
local passConnections = {}
local passPulse
local passEffect, nativePassVfx
local DURATION = 1.5
local FILL_COLOR = Color3.fromRGB(24, 112, 255)
local FILL_TRANSPARENCY = 0.05
local OUTLINE_COLOR = Color3.fromRGB(135, 210, 255)
local OUTLINE_TRANSPARENCY = 0

local function clearPassPulse()
    local s = passPulse
    passPulse = nil
    if not s then return end
    if s.loss then s.loss:Disconnect() end
    if s.folder then s.folder:Destroy() end
end

local function stopPassAwareness()
    disconnect(passConnections)
    clearPassPulse()
    passStatus = "Disabled"
end

local function activatePassAwareness()
    if not active or not passOn or not marker.Parent or not authorized() then return end
    local team = player.Team
    if not team or (team.Name ~= "Home" and team.Name ~= "Away") then return end
    local char = player.Character
    local values = char and char:FindFirstChild("Values")
    local hasBall = values and values:FindFirstChild("HasBall")
    if not hasBall or not hasBall:IsA("BoolValue") or not hasBall.Value then return end
    local ragdoll = char:FindFirstChild("IsRagdoll")
    if ragdoll and ragdoll:IsA("BoolValue") and ragdoll.Value then return end

    clearPassPulse()
    local folder = Instance.new("Folder")
    folder.Name = "BetterBLR_PassAwareness_Pulse"
    folder.Parent = workspace -- created locally; never parent inside characters
    local count, seen = 0, {}
    local function addHighlight(target)
        if not target or not target:IsA("Model") or not target.Parent or seen[target] then return end
        local humanoid = target:FindFirstChildOfClass("Humanoid")
        if not humanoid or humanoid.Health <= 0 then return end
        seen[target] = true
        local highlight = Instance.new("Highlight")
        highlight.Name = "PassAwareness"
        highlight.Adornee = target
        highlight.DepthMode = Enum.HighlightDepthMode.Occluded
        highlight.FillColor = FILL_COLOR
        highlight.FillTransparency = FILL_TRANSPARENCY
        highlight.OutlineColor = OUTLINE_COLOR
        highlight.OutlineTransparency = OUTLINE_TRANSPARENCY
        highlight.Parent = folder
        count = count + 1
    end

    -- One roster traversal per actual activation. No continuous scans.
    for _, teammate in ipairs(Players:GetPlayers()) do
        if teammate ~= player and teammate.Team == team then
            addHighlight(teammate.Character)
        end
    end

    -- v484 has an AI goalkeeper at workspace.AI.Home.GK or AI.Away.GK.
    -- Read only the local team's goalkeeper, once per pass request.
    local ai = workspace:FindFirstChild("AI")
    local ownSide = ai and ai:FindFirstChild(team.Name)
    local ownGK = ownSide and ownSide:FindFirstChild("GK")
    addHighlight(ownGK)
    if count == 0 then folder:Destroy(); return end
    local current = {folder=folder}
    passPulse = current
    -- Stop if the player passes or loses possession.
    current.loss = hasBall:GetPropertyChangedSignal("Value"):Connect(function()
        if passPulse == current and not hasBall.Value then clearPassPulse() end
    end)
    -- One expiration timer for the entire group. No repeating task.
    task.delay(DURATION, function()
        if passPulse == current then clearPassPulse() end
    end)
    print("[PassAwareness] Highlighted " .. count .. " teammates (including friendly AI GK if present)")
end

local function installPassAwareness()
    if not active or not authorized() then return end
    if #passConnections > 0 then return end
    if not nativePassVfx then
        local replicated = game:GetService("ReplicatedStorage")
        local effects = assert(replicated:FindFirstChild("Effects"), "Effects unavailable")
        local effect = assert(effects:FindFirstChild("Pass"), "Pass effect unavailable")
        assert(effect:IsA("ModuleScript"), "Unknown Pass effect")
        local packages = assert(replicated:FindFirstChild("Packages"), "Packages unavailable")
        local knitFolder = assert(packages:FindFirstChild("Knit"), "Knit unavailable")
        local knitModule = assert(knitFolder:FindFirstChild("KnitClient"), "KnitClient unavailable")
        local KnitClient = require(knitModule)
        local service = KnitClient.GetService("EffectsService")
        assert(service and service.Vfx, "Native pass signal unavailable")
        passEffect, nativePassVfx = effect, service.Vfx
    end
    if not active or not authorized() or not passOn then return end
    connect(passConnections, nativePassVfx, function(effect, payload)
        if not passOn or effect ~= passEffect or type(payload) ~= "table" then return end
        if not player.Character or payload.Char ~= player.Character then return end
        activatePassAwareness()
    end)
    connect(passConnections, player:GetPropertyChangedSignal("Team"), clearPassPulse)
    connect(passConnections, player.CharacterRemoving, clearPassPulse)
    -- Remove only our standalone prototype if it is still running.
    local qa = pg:FindFirstChild("BetterBLR_PassAwareness_QA")
    if qa and qa:IsA("Folder") then
        local uninstall = qa:FindFirstChild("Uninstall")
        if uninstall and uninstall:IsA("BindableEvent") then qa:Destroy() end
    end
    passStatus = "Native request connected"
    log("Pass Awareness ready (native cooldown)")
end

local function setPassAwareness(on)
    passOn = on
    if not on then stopPassAwareness(); return end
    local ok,err = pcall(installPassAwareness)
    if not ok then
        stopPassAwareness()
        passOn = false
        passStatus = "Unavailable"
        warn("[BetterBLR] Pass Awareness: " .. tostring(err))
    end
end

-- Native chat tabs + message-window prefix only. Leave BLR's existing
-- OnIncomingMessage callback, message text, delivery and moderation alone.
local textChat = game:GetService("TextChatService")
local chatConfig = textChat:FindFirstChildOfClass("ChannelTabsConfiguration")
local chatWindow = textChat:FindFirstChildOfClass("ChatWindowConfiguration")
local teamSlots = game:GetService("ReplicatedStorage"):FindFirstChild("Teams")
local chatTabsOn = chatConfig ~= nil
local originalChatTabs = chatConfig and chatConfig.Enabled
local appliedChatTabs
local chatPositionsOn = false

local validRoles = {GK=true, CF=true, CFL=true, CFR=true, CM=true, LW=true, RW=true, LM=true, RM=true}
local function roleOf(sender, team)
    local roster = teamSlots:FindFirstChild(team.Name) or teamSlots:FindFirstChild(team.Name .. "Team")
    if not roster then return nil end
    for _, slot in ipairs(roster:GetChildren()) do
        if slot:IsA("ObjectValue") and validRoles[slot.Name] then
            local occupant = slot.Value
            if occupant == sender or (sender.Character and occupant == sender.Character) then
                return slot.Name
            end
        end
    end
end
local function escapeChatName(s)
    return (s:gsub("&","&amp;"):gsub("<","&lt;"):gsub(">","&gt;"):gsub('"',"&quot;"):gsub("'","&apos;"))
end

-- Snapshot v484's ChatTag uses OnIncomingMessage, not OnChatWindowAdded.
-- Use the separate window callback so it keeps normal role/title tags.
-- No yields, loops over all players, remote calls, channel edits or history access.
local function decorateTeamMessage(message)
    if not active or not chatTabsOn or not chatPositionsOn or not marker.Parent or not authorized() then return end
    local team, source, channel = player.Team, message.TextSource, message.TextChannel
    if not team or (team.Name ~= "Home" and team.Name ~= "Away") or player.Neutral then return end
    if not source or not channel or channel.Name ~= "RBXTeam" .. team.TeamColor.Name then return end
    local sender = Players:GetPlayerByUserId(source.UserId)
    if not sender or sender.Team ~= team or sender.Neutral then return end
    local role = roleOf(sender, team)
    local prefix = "[" .. (role or "Team") .. "] " .. escapeChatName(sender.DisplayName) .. ":"
    local properties = chatWindow:DeriveNewMessageProperties()
    properties.PrefixText = "<font color='#" .. team.TeamColor.Color:ToHex() .. "'>" .. prefix .. "</font>"
    return properties
end
local function setChatPositions(on)
    if not on then
        if chatPositionsOn then
            chatPositionsOn = false
            -- Even if this client refuses nil, the old callback is inert.
            pcall(function() textChat.OnChatWindowAdded = nil end)
        end
        return
    end
    if chatPositionsOn then return end
    if not chatWindow or not teamSlots then
        warn("[BetterBLR] Team chat positions unavailable")
        return
    end
    local ok,err = pcall(function() textChat.OnChatWindowAdded = decorateTeamMessage end)
    chatPositionsOn = ok
    if not ok then warn("[BetterBLR] Team chat positions: " .. tostring(err)) end
end

local function setChatTabs(on)
    if not active or not authorized() or not chatConfig or not chatConfig.Parent then return end
    local ok,err = pcall(function() chatConfig.Enabled = on end)
    if ok then
        chatTabsOn = on
        appliedChatTabs = on
        setChatPositions(on)
    else
        chatTabsOn = chatConfig.Enabled
        warn("[BetterBLR] Chat tabs: " .. tostring(err))
    end
end

local function restoreChatTabs()
    setChatPositions(false)
    if chatConfig and chatConfig.Parent and appliedChatTabs ~= nil
        and chatConfig.Enabled == appliedChatTabs then
        chatConfig.Enabled = originalChatTabs
    end
end

-- Reduced Post FX: opt-in, only active global bloom and sun rays.
-- Map lighting can be swapped locally; watch Lighting's direct children only
-- while enabled. Never watch Workspace, camera effects, or effect properties.
local lighting = game:GetService("Lighting")
local postFXSession
local function reducePostEffect(state, effect)
    if postFXSession ~= state or not active or not authorized() or effect.Parent ~= lighting then return end
    if not (effect:IsA("BloomEffect") or effect:IsA("SunRaysEffect")) then return end
    if effect.Enabled then
        effect.Enabled = false
        state.changed[effect] = true
    end
end

local function restorePostEffect(state, effect)
    if not state.changed[effect] then return end
    state.changed[effect] = nil
    -- Only undo a change we made. Do not force-enable initially disabled
    -- effects, or keep references to removed/destroyed effects.
    pcall(function()
        if not effect.Enabled then effect.Enabled = true end
    end)
end

local function stopReducedPostFX()
    local state = postFXSession
    postFXSession = nil
    if not state then return end
    disconnect(state.connections)
    for effect in pairs(state.changed) do restorePostEffect(state,effect) end
end

local function setReducedPostFX(on)
    if not on then stopReducedPostFX(); return end
    if postFXSession or not active or not authorized() then return end
    local state = {changed={},connections={}}
    postFXSession = state
    local ok,err = pcall(function()
        connect(state.connections,lighting.ChildAdded,function(effect)
            reducePostEffect(state,effect)
        end)
        connect(state.connections,lighting.ChildRemoved,function(effect)
            if postFXSession == state and effect.Parent ~= lighting then
                restorePostEffect(state,effect)
            end
        end)
        -- One small pass over the active lighting objects when switched on.
        for _,effect in ipairs(lighting:GetChildren()) do reducePostEffect(state,effect) end
    end)
    if not ok then
        stopReducedPostFX()
        warn("[BetterBLR] Reduced Post FX: " .. tostring(err))
    end
end

-- Universal Moon cutscene VFX: one native 3-position control.
-- Red (0% reduction): original. Yellow (50% reduction): half bursts.
-- Green (100% reduction): minimum, additionally reducing native beams, trails and marked
-- screen/spin effects. Do not blanket-hide arbitrary MeshParts or Decals:
-- character rigs, balls and scenery can also live inside the VFX container.
local cutsceneAssets = game:GetService("ReplicatedStorage"):FindFirstChild("Assets")
local cutsceneFiles = cutsceneAssets and cutsceneAssets:FindFirstChild("MoonCutsceneFiles")
local cutsceneDensity = 100
local cutsceneVFX = {}
do
    local state
    local zeroSpin = Vector3.new(0,0,0)
    local transparent = NumberSequence.new(1)
    local noWidth = NumberSequence.new(0)
    local beamWidths = {"Width0","Width1","StartWidth0","StartWidth1",
        "Width0_Start","Width0_End","Width1_Start","Width1_End"}

    local function inVFX(obj)
        local node = obj.Parent
        while node and node ~= cutsceneFiles do
            local parent = node.Parent
            if parent and parent.Parent == cutsceneFiles then return node.Name == "VFX" end
            node = parent
        end
        return false
    end

    local function meshEmitter(obj)
        local a,b = obj:FindFirstChild("Start"),obj:FindFirstChild("End")
        return a and b and a:IsA("BasePart") and b:IsA("BasePart")
    end

    local function modelKind(obj)
        if meshEmitter(obj) then return "mesh" end
        if obj:GetAttribute("SpinRotation") ~= nil or obj:GetAttribute("Scale_Start") ~= nil
            or obj:GetAttribute("Scale_End") ~= nil then return "spin" end
    end

    local function screenEmitter(obj)
        if not obj:GetAttribute("Enabled") then return false end
        -- Native emitter treats shockwave-tagged attachments differently.
        for _,child in ipairs(obj:GetChildren()) do
            if child:IsA("Attachment") and child:HasTag("Shockwave") then return false end
        end
        return true
    end

    local function kind(obj)
        local class = obj.ClassName
        if class == "ParticleEmitter" then return "particle" end
        if class == "Beam" then return "beam" end
        if class == "Trail" then return "trail" end
        if class == "Model" then return modelKind(obj) end
        if obj:IsA("BasePart") and screenEmitter(obj) then return "screen" end
    end

    -- Reuse the original value across mode changes; if the native game
    -- independently edits a value, adopt that newer value as the base.
    -- nil-valued attributes are preserved correctly on restore.
    local function edit(rec,obj,attribute,key,rule,minimum)
        local id = (attribute and "a:" or "p:") .. key
        local saved = rec.fields[id]
        if cutsceneDensity==50 and rule~="count" and rule~="rate" and not saved then return end
        local current
        if attribute then current = obj:GetAttribute(key) else current = obj[key] end
        local original = current
        if saved and current == saved.applied then original = saved.original end
        local wanted = original
        if rule == "count" then
            if cutsceneDensity == 0 then wanted = 0
            elseif type(original) == "number" and original >= 2 and original < math.huge then
                wanted = math.max(1,math.floor(original * cutsceneDensity / 100 + 0.5))
            end
        elseif rule == "rate" then
            wanted = original * cutsceneDensity / 100
        elseif cutsceneDensity == 0 and (rule ~= "existing" or original ~= nil) then
            wanted = minimum
        end
        if current ~= wanted then
            if attribute then obj:SetAttribute(key,wanted);current=obj:GetAttribute(key)
            else obj[key]=wanted;current=obj[key] end
        end
        if original == current then
            rec.fields[id] = nil
        else
            rec.fields[id] = {attribute=attribute,key=key,original=original,applied=current}
        end
    end

    local function restore(rec,obj)
        pcall(function()
            for _,v in pairs(rec.fields) do
                if v.attribute then
                    if obj:GetAttribute(v.key)==v.applied then obj:SetAttribute(v.key,v.original) end
                elseif obj[v.key]==v.applied then obj[v.key]=v.original end
            end
        end)
        table.clear(rec.fields)
    end

    local function apply(rec,obj)
        local k=rec.kind
        if cutsceneDensity==50 and k~="particle" and k~="mesh" and next(rec.fields)==nil then return end
        if k=="particle" then
            edit(rec,obj,true,"EmitCount","count")
            edit(rec,obj,false,"Rate","rate")
        elseif k=="mesh" then
            edit(rec,obj,true,"EmitCount","count")
            edit(rec,obj,true,"Enabled","existing",false)
        elseif k=="spin" then
            edit(rec,obj,true,"SpinRotation","existing",zeroSpin)
            edit(rec,obj,true,"Scale_Start","existing",1)
            edit(rec,obj,true,"Scale_End","existing",1)
        elseif k=="beam" then
            -- Native Beam.emit consumes both old/new width attribute forms.
            edit(rec,obj,false,"Enabled","minimum",false)
            edit(rec,obj,false,"Transparency","minimum",transparent)
            edit(rec,obj,false,"Width0","minimum",0)
            edit(rec,obj,false,"Width1","minimum",0)
            for _,key in ipairs(beamWidths) do edit(rec,obj,true,key,"minimum",0) end
            edit(rec,obj,true,"Transparency_Scale_Start","minimum",1)
            edit(rec,obj,true,"Transparency_Scale_End","minimum",1)
        elseif k=="trail" then
            edit(rec,obj,false,"Enabled","minimum",false)
            edit(rec,obj,false,"Transparency","minimum",transparent)
            edit(rec,obj,false,"WidthScale","minimum",noWidth)
        elseif k=="screen" then
            edit(rec,obj,true,"Enabled","existing",false)
            edit(rec,obj,false,"Transparency","minimum",1)
        end
    end

    local function remove(s,obj)
        local rec=s.records[obj]
        if not rec then return end
        s.records[obj]=nil
        restore(rec,obj)
    end

    local function register(s,obj,reclassify)
        if state~=s or not active then return end
        local rec=s.records[obj]
        if rec and not reclassify then return end
        -- Only inspect the hierarchy for genuine native effect candidates.
        local k=kind(obj)
        if not k or not inVFX(obj) then return end
        if rec then
            if rec.kind==k then return end
            remove(s,obj)
        end
        rec={kind=k,fields={}}
        s.records[obj]=rec
        apply(rec,obj)
    end

    local function stop()
        local s=state
        state,cutsceneDensity=nil,100
        if not s then return end
        disconnect(s.connections)
        for obj in pairs(s.records) do remove(s,obj) end
    end
    cutsceneVFX.stop=stop

    function cutsceneVFX.set(density)
        if density==100 then stop();log("Cutscene VFX: 100% (normal)");return end
        if density~=50 and density~=0 then return end
        if not active or not authorized() or not cutsceneFiles or not cutsceneFiles.Parent then return end
        if state and cutsceneDensity==density then return end
        cutsceneDensity=density
        local ok,err=pcall(function()
            local s=state
            if s then
                -- Mid/min switches reuse cached candidates; no second hierarchy scan.
                for obj,rec in pairs(s.records) do
                    if inVFX(obj) then apply(rec,obj) else remove(s,obj) end
                end
                return
            end
            s={records={},connections={}}
            state=s
            connect(s.connections,cutsceneFiles.DescendantAdded,function(obj)
                register(s,obj,false)
                -- Start/End children may stream after their mesh-emitter model.
                if obj:IsA("BasePart") and (obj.Name=="Start" or obj.Name=="End") then
                    local parent=obj.Parent
                    if parent and parent:IsA("Model") then register(s,parent,true) end
                end
            end)
            connect(s.connections,cutsceneFiles.DescendantRemoving,function(obj)
                if state==s then remove(s,obj) end
            end)
            connect(s.connections,cutsceneFiles.Destroying,stop)
            -- One pass through each currently loaded source's VFX when enabled.
            -- No game-wide watcher, Workspace traversal, timer or frame signal.
            for _,root in ipairs(cutsceneFiles:GetChildren()) do
                local vfx=root:FindFirstChild("VFX")
                if vfx then
                    for _,obj in ipairs(vfx:GetDescendants()) do register(s,obj,false) end
                end
            end
        end)
        if not ok then
            stop()
            warn("[BetterBLR] Cutscene VFX: "..tostring(err))
        else
            log("Cutscene VFX: "..tostring(cutsceneDensity).."%")
        end
    end

    function cutsceneVFX.status()
        local counts={}
        if state then
            for _,rec in pairs(state.records) do
                counts[rec.kind]=(counts[rec.kind] or 0)+1
            end
        end
        return counts
    end
end

-- Reserve consecutive slots after a known graphics toggle. Use gaps
-- first, then move only the earlier rows that would collide. Never renumber PSPlus.
local graphics = {"Shadows", "FastMode", "Crowd", "CosmeticPhysics", "HideOthersCosmetics"}
local function slots(orders, cut, count)
    local first = orders[cut] + 1
    if orders[cut+1] then first = math.min(first, orders[cut+1] - count) end
    first = math.min(first, 2147483648 - count)
    local changed = {}
    local cap = first - 1
    for i = cut, 1, -1 do
        if orders[i] <= cap then break end
        if cap < -2147483648 then return nil end
        changed[i] = cap
        cap = cap - 1
    end
    return first, changed
end

local function restoreOrders(s)
    for obj, record in pairs(s.orders) do
        if obj.Parent and obj.LayoutOrder == record.applied then
            obj.LayoutOrder = record.original
        end
    end
    table.clear(s.orders)
end

local function arrange(s)
    restoreOrders(s)
    local items, order = {}, {}
    for index, obj in ipairs(s.scroll:GetChildren()) do
        if obj:IsA("GuiObject") and not s.ours[obj] then
            table.insert(items, {object=obj, index=index, order=obj.LayoutOrder})
        end
    end
    table.sort(items, function(a,b)
        if a.order == b.order then return a.index < b.index end
        return a.order < b.order
    end)
    local byName, boundary = {}, #items+1
    for i, item in ipairs(items) do
        local name = item.object.Name
        order[i] = item.order
        byName[name] = i
        if name == "PSPlus" then boundary = math.min(boundary, i) end
    end
    local cut
    for _, name in ipairs(graphics) do
        local i = byName[name]
        if i and i < boundary and items[i].object.Visible then cut = i break end
    end
    if not cut then return false, "No visible graphics row before PSPlus" end
    local first, changes = slots(order, cut, #s.rows)
    if not first then return false, "No free layout range" end
    for index, nextOrder in pairs(changes) do
        local item = items[index]
        s.orders[item.object] = {original=item.order, applied=nextOrder}
        item.object.LayoutOrder = nextOrder
    end
    for offset, row in ipairs(s.rows) do
        row.LayoutOrder = first + offset - 1
        row.Parent = s.scroll
    end
    s.after = items[cut].object.Name
    return true
end

local function detach()
    local s = session
    session = nil
    if not s then return end
    disconnect(s.connections)
    release(s)
    for _, row in ipairs(s.rows) do row:Destroy() end
    restoreOrders(s)
end

local function cleanup(destroy)
    if not active then return end
    active=false;stopHUD();stopPassAwareness();restoreChatTabs();stopReducedPostFX();cutsceneVFX.stop();disconnect(all);restoreMenuModals();stopCursor();detach()
    if destroy and marker.Parent then marker:Destroy() end
    log("Removed; original settings, menu modals, cursor, chat tabs, post FX and cutscene VFX restored")
end
connect(all,stop.Event,function() cleanup(true) end)
connect(all,marker.Destroying,function() cleanup(false) end)
connect(all,workspace:GetAttributeChangedSignal("CustomServerOwnerId"),function() if not authorized() then cleanup(true) end end)

local function findTitle(row,exclude)
    local best,score=nil,-1
    for _,d in ipairs(row:GetDescendants()) do
        if d:IsA("TextLabel") and not d:IsDescendantOf(exclude) and d.Text:match("%S") then
            local n=d.TextSize+((d.Name:lower():find("title",1,true) or d.Name:lower():find("name",1,true)) and 100 or 0)
            if n>score then best,score=d,n end
        end
    end
    return best
end

local function canCopy(obj)
    if not obj or not obj:IsA("GuiObject") or not obj.Archivable then return false end
    local val = obj:FindFirstChild("Val")
    local button = val and val:FindFirstChild("Bttn")
    return val and val:IsA("GuiObject") and button and button:IsA("GuiButton") and findTitle(obj,val)
end

local function toggle(s, template, name, caption, get, set)
    local row = assert(template:Clone(), "Could not copy toggle")
    table.insert(s.rows,row)
    s.ours[row] = true
    row.Name = "NativePreview" .. name
    row.Visible = true
    local val = row:FindFirstChild("Val")
    local b = val and val:FindFirstChild("Bttn")
    assert(b and b:IsA("GuiButton"), "Toggle button unavailable")
    local label = assert(findTitle(row,val), "Toggle title unavailable")
    for _,obj in ipairs(row:GetDescendants()) do
        if obj:IsA("LuaSourceContainer") then
            obj:Destroy()
        elseif obj:IsA("GuiButton") and obj ~= b and not b:IsDescendantOf(obj) then
            obj.Interactable = false
            obj.Active = false
        end
    end
    label.AutoLocalize = false
    label.Text = caption
    label.TextXAlignment = Enum.TextXAlignment.Left
    label.TextWrapped = false
    label.TextTruncate = Enum.TextTruncate.AtEnd
    -- Use the free space up to the switch if the template has a narrow title.
    if label.Parent == row and val.Parent == row and not row:FindFirstChildOfClass("UIListLayout") then
        local function align()
            if session ~= s or not row.Parent then return end
            local w = row.AbsoluteSize.X
            local left = 0.02
            local edge = w > 0 and (val.AbsolutePosition.X - row.AbsolutePosition.X) / w or 0.70
            if edge < 0.55 or edge > 1 then edge = 0.70 end
            local width = edge - left - 0.03
            local pos, size = label.Position, label.Size
            label.Position = UDim2.new(left + label.AnchorPoint.X*width,0,pos.Y.Scale,pos.Y.Offset)
            label.Size = UDim2.new(width,0,size.Y.Scale,size.Y.Offset)
        end
        task.defer(align)
    end
    local function paint()
        local on = get()
        local c = on and Color3.fromRGB(104,208,99) or Color3.fromRGB(208,67,67)
        b.Position = UDim2.new(on and 0.75 or 0.25,0,0.5,0)
        b.BackgroundColor3 = c
        val.BackgroundColor3 = c
    end
    b.Active = true
    b.Interactable = true
    connect(s.connections,b.Activated,function()
        if session == s and active and authorized() then
            set(not get())
            paint()
        end
    end)
    paint()
    return label
end

-- Native three-position switch: red (off), yellow (half), green (max).
-- A click advances left -> center -> right -> left. No extra UI panel.
local function cutsceneVFXSwitch(s,template)
    local row=assert(template:Clone(),"Could not copy VFX switch")
    table.insert(s.rows,row)
    s.ours[row]=true
    row.Name="NativePreviewCutsceneVFX"
    row.Visible=true
    local val=row:FindFirstChild("Val")
    local b=val and val:FindFirstChild("Bttn")
    assert(b and b:IsA("GuiButton"),"VFX switch button unavailable")
    local label=assert(findTitle(row,val),"VFX switch title unavailable")
    for _,obj in ipairs(row:GetDescendants()) do
        if obj:IsA("LuaSourceContainer") then obj:Destroy()
        elseif obj:IsA("GuiButton") and obj~=b and not b:IsDescendantOf(obj) then
            obj.Interactable=false;obj.Active=false
        end
    end
    label.AutoLocalize=false
    label.TextXAlignment=Enum.TextXAlignment.Left
    label.TextWrapped=false
    label.TextTruncate=Enum.TextTruncate.AtEnd
    -- Fit the three centered positions inside the original switch track.
    b.Size=UDim2.new(0.28,0,b.Size.Y.Scale,b.Size.Y.Offset)
    b.AnchorPoint=Vector2.new(0.5,b.AnchorPoint.Y)
    local colors={
        [100]=Color3.fromRGB(208,67,67),
        [50]=Color3.fromRGB(225,186,62),
        [0]=Color3.fromRGB(104,208,99)
    }
    local positions={[100]=0.17,[50]=0.5,[0]=0.83}
    local function paint()
        local color=colors[cutsceneDensity]
        label.Text="Cutscene FX Reduction: "..(100-cutsceneDensity).."%"
        b.Position=UDim2.new(positions[cutsceneDensity],0,0.5,0)
        b.BackgroundColor3=color
        val.BackgroundColor3=color
    end
    -- Same title-space adjustment as native toggle clones.
    if label.Parent==row and val.Parent==row and not row:FindFirstChildOfClass("UIListLayout") then
        task.defer(function()
            if session~=s or not row.Parent then return end
            local w=row.AbsoluteSize.X
            local edge=w>0 and (val.AbsolutePosition.X-row.AbsolutePosition.X)/w or 0.70
            if edge<0.55 or edge>1 then edge=0.70 end
            local left=0.02
            local width=edge-left-0.03
            local pos,size=label.Position,label.Size
            label.Position=UDim2.new(left+label.AnchorPoint.X*width,0,pos.Y.Scale,pos.Y.Offset)
            label.Size=UDim2.new(width,0,size.Y.Scale,size.Y.Offset)
        end)
    end
    b.Active=true
    b.Interactable=true
    connect(s.connections,b.Activated,function()
        if session==s and active and authorized() then
            cutsceneVFX.set(cutsceneDensity==0 and 100 or cutsceneDensity-50)
            paint()
        end
    end)
    paint()
end

local lastWarning
local function report(reason)
    if reason ~= lastWarning then warn("[BetterBLR] " .. reason) end
    lastWarning = reason
end

local function mount()
    if not active or not authorized() then return end
    local screen = pg:FindFirstChild("Settings")
    local outer = screen and screen:FindFirstChild("BG")
    local panel = outer and outer:FindFirstChild("BG")
    local scroll = panel and panel:FindFirstChild("ScrollingFrame")
    local layout = scroll and scroll:FindFirstChildOfClass("UIListLayout")
    if session then return end
    if not screen or not screen:IsA("ScreenGui") or not outer or not outer:IsA("GuiObject")
        or not panel or not panel:IsA("GuiObject") or not scroll or not scroll:IsA("ScrollingFrame") then return end
    if not layout or layout.SortOrder ~= Enum.SortOrder.LayoutOrder
        or layout.FillDirection ~= Enum.FillDirection.Vertical then
        report("Waiting for a vertical Settings list with LayoutOrder")
        return
    end
    if scroll.AutomaticCanvasSize ~= Enum.AutomaticSize.Y and scroll.AutomaticCanvasSize ~= Enum.AutomaticSize.XY then
        report("Settings list has a fixed canvas")
        return
    end
    local template
    for _,name in ipairs({"Shadows","FastMode","Crowd","HideOthersCosmetics","DisableNELChatTag"}) do
        local obj = scroll:FindFirstChild(name)
        if canCopy(obj) then template = obj break end
    end
    if not template then report("Waiting for a complete graphics toggle") return end
    local s = {screen=screen,outer=outer,panel=panel,scroll=scroll,layout=layout,
               rows={},ours={},orders={},connections={},docked=false}
    session = s
    if cutsceneFiles then
        cutsceneVFXSwitch(s,template)
    end
    toggle(s,template,"ReducedPostFX","Reduced Post FX",function() return postFXSession~=nil end,setReducedPostFX)
    toggle(s,template,"NetworkInfo","Performance HUD",function() return hudOn end,setHUD)
    toggle(s,template,"SideDock","Side Dock",function() return sideDock end,function(v)
        sideDock = v
        place(s)
    end)
    toggle(s,template,"PassAwareness","Pass Awareness",function() return passOn end,setPassAwareness)
    if chatConfig then
        toggle(s,template,"TeamChatTabs","Team Chat",function() return chatTabsOn end,setChatTabs)
    end
    local ok,reason = arrange(s)
    if not ok then detach() report(reason) return end
    -- One event for actual opens/closes, not a recurring update.
    connect(s.connections,screen:GetPropertyChangedSignal("Enabled"),function()
        if not active or session ~= s or not s.docked then return end
        if screen.Enabled then animateDock(s) else finishMotion(s) end
    end)
    place(s)
    lastWarning = nil
    log("Settings mounted after " .. s.after .. ". BetterBLR controls are ready.")
end

-- Bind to the existing Settings icon once; no startup polling or global
-- icon watchers. The selected event is needed for each actual button click.
local topbarFixed = false
local function installTopbarFix()
    local shared = game:GetService("ReplicatedStorage"):FindFirstChild("Shared")
    local folder = shared and shared:FindFirstChild("TopbarPlus")
    local module = folder and folder:FindFirstChild("Icon")
    if not module or not module:IsA("ModuleScript") then
        warn("[BetterBLR] TopbarPlus module not found")
        return
    end
    local Icon = require(module)
    if not active or not authorized() or type(Icon) ~= "table" or type(Icon.getIcons) ~= "function" then return end
    local gear
    for _,icon in pairs(Icon.getIcons()) do
        local ok,image = pcall(function() return icon:getInstance("IconImage").Image end)
        if ok and tostring(image):match("(%d+)%D*$") == "7059346373" then
            if gear then warn("[BetterBLR] Ambiguous Settings icon"); return end
            gear = icon
        end
    end
    if not gear or not gear.selected or type(gear.deselect) ~= "function" then
        warn("[BetterBLR] Settings gear not found; execute after the game finishes loading")
        return
    end
    local function reset()
        if active and authorized() and gear.isSelected then gear:deselect("BetterBLR",gear) end
    end
    connect(all,gear.selected,function() task.defer(reset) end)
    task.defer(reset)
    topbarFixed = true
    log("Settings gear fixed: one click per toggle")
end

-- On-demand snapshot only, no rolling benchmark or asset preload.
local diagnostics=Instance.new("BindableFunction")
diagnostics.Name="Diagnostics";diagnostics.Parent=marker
diagnostics.OnInvoke=function()
    if not active or not authorized() then return nil end
    local ok,mem=pcall(function() return Stats:GetTotalMemoryUsageMb() end)
    return {version="0.2.21",fps=lastFPS,ping=lastPing,hudOn=hudOn,memoryMB=ok and mem or nil,
        nativeSettingsMounted=session~=nil,settingsDocked=session~=nil and session.docked or false,
        insertedAfter=session and session.after or nil,sideDock=sideDock,
        questModalStatus=modalStatus.Quests,menuModalStatus=table.clone(modalStatus),
        topbarFixed=topbarFixed,cursorLayerMounted=false,cursorPriorityRaised=cursorSession~=nil,
        cursorStatus=cursorStatus,warning=lastWarning,passAwareness=passOn,passAwarenessStatus=passStatus,teamChatTabs=chatTabsOn,teamChatPositions=chatPositionsOn,reducedPostFX=postFXSession~=nil,cutsceneParticleDensity=cutsceneDensity,cutsceneVFXDensity=cutsceneDensity,cutsceneVFXReduction=100-cutsceneDensity,
        cutsceneVFXCandidates=cutsceneVFX.status()}
end
setPassAwareness(true)
if not active or not authorized() then return end
-- Retire the standalone position QA before taking ownership of its callback.
local chatQA = pg:FindFirstChild("BetterBLR_TeamChatPositions_QA")
if chatQA and chatQA:IsA("Folder") then
    chatQA:Destroy()
    pcall(function() textChat.OnChatWindowAdded = nil end)
end
-- Retire standalone QA before either native setting can edit the templates.
for _, qaName in ipairs({
    "BetterBLR_SnuffyCutsceneParticles_QA",
    "BetterBLR_SnuffyVFX_Reduction_QA",
    "BetterBLR_SnuffyVFX_Reduction_QA_v2",
    "BetterBLR_SnuffyVFX_Standalone_QA_v3",
}) do
    local qa = pg:FindFirstChild(qaName)
    if qa then
        local disableQA = qa:FindFirstChild("Disable")
        local ok = disableQA and disableQA:IsA("BindableFunction") and pcall(function() disableQA:Invoke() end)
        if not ok or qa.Parent then
            cutsceneFiles = nil
            warn("[BetterBLR] Standalone cutscene QA still active; rejoin to enable cutscene settings: " .. qaName)
        end
    end
end
if chatConfig then setChatTabs(true) end
local ok,err = pcall(mount)
if not ok then detach(); report(tostring(err)) end
applyCursorPriority()
applyMenuModals()
startHUD()
local topbarOK,topbarError=pcall(installTopbarFix)
if not topbarOK then warn("[BetterBLR] Topbar fix: "..tostring(topbarError)) end
log("v0.2.21 loaded. Cutscene VFX Reduction: 0% (normal).")
