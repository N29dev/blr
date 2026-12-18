-- BetterBLR v0.2.27 | Native Settings preview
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

-- Jersey presentation: reuse the existing local-only selector's appearance resolver.
-- No background listeners until a kit is selected; one runtime per activation.
-- Original clothes, ring colors and scoreboard presentation are restored on exit.
local jersey = {available=false}
do
local RS=game:GetService("ReplicatedStorage")
local blocked=false
local previous=pg:FindFirstChild("N29LocalJerseySelector")
if previous then
  local event=previous:FindFirstChild("Uninstall")
  if event and event:IsA("BindableEvent") then event:Fire() end
  for _=1,20 do if not previous.Parent then break end;task.wait(.05) end
  blocked=previous.Parent~=nil
  if blocked then warn("[BetterBLR] Jersey Selector still active; rejoin to enable integrated jerseys.") end
end
local ok,registry=pcall(function() return require(RS.Shared.TeamJerseys) end)
if not ok or type(registry)~="table" or blocked then registry={} end
local colorOK,teamColors=pcall(function() return require(RS.Shared.TeamColors) end)
local KIT_NAMES = {
  Home = {"Blue", "Black", "Manshine", "Bastard", "Ubers", "Arsenal", "Brazil", "White", "Real"},
  Away = {"Blue Lock U20 Alternate", "Red", "Japan", "Barcha", "PXG", "Nigeria", "Spain", "France", "England"},
}
local presets = {}
for _, side in ipairs({"Home", "Away"}) do
  for index, kit in pairs(type(registry[side]) == "table" and registry[side] or {}) do
    if type(kit) == "table" and type(kit.Shirt) == "string" and type(kit.Pants) == "string" then
      local names = KIT_NAMES[side]
      local label = names and names[tonumber(index)] or kit.Name or (side .. " kit " .. tostring(index))
      local k = {label = label, side = side, index = tostring(index), shirt = kit.Shirt, pants = kit.Pants, logo = kit.Logo}
      table.insert(presets, k)
    end
  end
end
table.sort(presets, function(a,b)
  local x,y = a.label:lower(),b.label:lower()
  if x ~= y then return x < y end
  if a.side ~= b.side then return a.side < b.side end
  return a.index < b.index
end)

local DEFAULT_INDEX = {Home="1", Away="2"}
local defaultKits = {}
for _,k in ipairs(presets) do
  if k.index == DEFAULT_INDEX[k.side] then defaultKits[k.side] = k end
end
local defaultAvailable = defaultKits.Home ~= nil and defaultKits.Away ~= nil
local defaultEnabled = false
local selected = {Home = nil, Away = nil}
local function effectiveKit(side)
  if not side then return nil end
  if defaultEnabled then return defaultKits[side] end
  return selected[side]
end

jersey.available=#presets>0
jersey.defaultAvailable=defaultAvailable
local function newRuntime()
local active = true
local globals, records = {}, {}
local function kitColor(kit)
  local colors=colorOK and type(teamColors)=="table" and kit and teamColors[kit.side]
  local color=colors and colors[tonumber(kit.index)]
  return typeof(color)=="Color3" and color or nil
end
local function connect(list, signal, callback)
  local c = signal:Connect(callback); table.insert(list,c); return c
end
local function disconnect(list)
  for _,c in ipairs(list) do c:Disconnect() end
  table.clear(list)
end
local function restorePart(p)
  if not p then return end
  if p.obj.Parent and p.applied ~= nil and p.obj[p.prop] == p.applied then
    p.obj[p.prop] = p.original
  end
  p.applied = nil
end
local function restore(r)
  r.busy = true
  restorePart(r.shirt); restorePart(r.pants); restorePart(r.ring)
  r.busy = false
end
local function teamOf(p)
  local t = p.Team
  return t and (t.Name == "Home" or t.Name == "Away") and t.Name or nil
end
local schedule, apply
local function readPart(r, key, obj, prop)
  local old = r[key]
  if old and old.obj == obj then return end
  if old then
    if old.conn then old.conn:Disconnect() end
    restorePart(old)
  end
  r[key] = nil
  if not obj then return end
  local p = {obj = obj, prop = prop, original = obj[prop], applied = nil}
  r[key] = p
  p.conn = obj:GetPropertyChangedSignal(prop):Connect(function()
    if not active or r.busy or r[key] ~= p then return end
    local value = obj[prop]
    if p.applied ~= nil and value == p.applied then return end
    p.original = value; p.applied = nil
    schedule(r)
  end)
end
local function clearCharacter(r)
  restore(r)
  disconnect(r.charConns)
  for _,key in ipairs({"shirt","pants","ring"}) do
    local p = r[key]
    if p and p.conn then p.conn:Disconnect() end
    r[key] = nil
  end
  r.character = nil
end
apply = function(r)
  if not active or records[r.key] ~= r then return end
  local ch = r.character
  if not ch or not ch.Parent or (r.player and ch ~= r.player.Character) then restore(r); return end
  if r.npcSide then
    local ai=workspace:FindFirstChild("AI")
    local team=ai and ai:FindFirstChild(r.npcSide)
    if not team or team:FindFirstChild("GK")~=ch then restore(r);return end
  end
  local side = r.npcSide or teamOf(r.player)
  local kit = effectiveKit(side)
  r.busy = true
  if not kit then
    for _,key in ipairs({"shirt","pants","ring"}) do
      local p=r[key]
      if p then
        if p.conn then p.conn:Disconnect() end
        restorePart(p);r[key]=nil
      end
    end
    r.busy=false
    return
  end
  readPart(r,"shirt",ch:FindFirstChildOfClass("Shirt"),"ShirtTemplate")
  readPart(r,"pants",ch:FindFirstChildOfClass("Pants"),"PantsTemplate")
  local s,p = r.shirt,r.pants
  if kit and s then
    s.applied=kit.shirt
    if s.obj.ShirtTemplate~=kit.shirt then s.obj.ShirtTemplate=kit.shirt end
  else restorePart(s) end
  if kit and p then
    p.applied=kit.pants
    if p.obj.PantsTemplate~=kit.pants then p.obj.PantsTemplate=kit.pants end
  else restorePart(p) end
  local ring=ch:FindFirstChild("Ring")
  local misc=RS:FindFirstChild("Assets")
  misc=misc and misc:FindFirstChild("Misc")
  local template=misc and misc:FindFirstChild("Ring")
  if not (ring and template and ring:IsA("BasePart") and ring.ClassName==template.ClassName and not ring.Archivable) then ring=nil end
  readPart(r,"ring",ring,"Color")
  local marker=r.ring
  local tint=kitColor(kit)
  if marker and tint then
    marker.applied=tint
    if marker.obj.Color~=tint then marker.obj.Color=tint end
  else restorePart(marker) end
  r.busy = false
end
schedule = function(r)
  if not active or r.pending then return end
  r.pending = true
  task.defer(function()
    r.pending = false
    if active and records[r.key] == r then
      local worked, err = pcall(apply,r)
      if not worked then r.busy = false; warn("[BetterBLR Jerseys] " .. tostring(err)) end
    end
  end)
end
local function attachCharacter(r,ch)
  clearCharacter(r)
  r.character = ch
  if not ch then return end
  local function clothing(child)
    if child:IsA("Shirt") or child:IsA("Pants") or child.Name=="Ring" then schedule(r) end
  end
  connect(r.charConns,ch.ChildAdded,clothing)
  connect(r.charConns,ch.ChildRemoved,clothing)
  connect(r.charConns,ch.AncestryChanged,function() schedule(r) end)
  schedule(r)
end
local function watch(p)
  if records[p] then return end
  local r = {key=p,player=p,conns={},charConns={}}
  records[p] = r
  connect(r.conns,p.CharacterAdded,function(ch) attachCharacter(r,ch) end)
  connect(r.conns,p.CharacterRemoving,function(ch) if r.character == ch then clearCharacter(r) end end)
  connect(r.conns,p:GetPropertyChangedSignal("Team"),function() schedule(r) end)
  if p.Character then attachCharacter(r,p.Character) end
end
local function unwatch(p)
  local r = records[p]; if not r then return end
  records[p] = nil
  clearCharacter(r); disconnect(r.conns)
end
local aiConns, aiModels = {}, {}
local aiRoot, aiPending
local syncAI
local function scheduleAI()
  if not active or aiPending then return end
  aiPending=true
  task.defer(function()
    aiPending=false
    if active then syncAI() end
  end)
end
syncAI=function()
  local root=workspace:FindFirstChild("AI")
  if root~=aiRoot then
    disconnect(aiConns);aiRoot=root
    if root then
      local function changed(obj)
        if obj.Name=="Home" or obj.Name=="Away" or obj.Name=="GK" then scheduleAI() end
      end
      connect(aiConns,root.DescendantAdded,changed)
      connect(aiConns,root.DescendantRemoving,changed)
    end
  end
  for _,side in ipairs({"Home","Away"}) do
    local team=root and root:FindFirstChild(side)
    local model=team and team:FindFirstChild("GK")
    if model and not model:IsA("Model") then model=nil end
    local old=aiModels[side]
    if old~=model then
      if old then unwatch(old) end
      aiModels[side]=model
      if model then
        local r={key=model,npcSide=side,conns={},charConns={}}
        records[model]=r
        attachCharacter(r,model)
      end
    end
  end
end
local boardRecords, boardPending, boardBusy = {}, false, false
local refreshBoard
local function scheduleBoard()
  if not active or boardPending then return end
  boardPending=true
  task.defer(function()
    boardPending=false
    if active then
      local ok,err=pcall(refreshBoard)
      boardBusy=false
      if not ok then warn("[BetterBLR Jerseys] Scoreboard: "..tostring(err)) end
    end
  end)
end
local function releaseBoardProperty(record)
  if record.conn then record.conn:Disconnect() end
  if record.obj.Parent and record.applied~=nil and record.obj[record.prop]==record.applied then
    record.obj[record.prop]=record.original
  end
end
local function clearBoardSide(side)
  local r=boardRecords[side]
  if not r then return end
  boardRecords[side]=nil
  for _,record in pairs(r.props) do releaseBoardProperty(record) end
  if r.ownGradient then r.ownGradient:Destroy() end
end
local function boardProperty(r,key,obj,prop,value)
  local record=r.props[key]
  if record and (record.obj~=obj or record.prop~=prop) then
    releaseBoardProperty(record);r.props[key]=nil;record=nil
  end
  if not obj then return end
  if not record then
    record={obj=obj,prop=prop,original=obj[prop]}
    r.props[key]=record
    record.conn=obj:GetPropertyChangedSignal(prop):Connect(function()
      if not active or boardBusy or r.props[key]~=record then return end
      local now=obj[prop]
      if now==record.applied then return end
      record.original=now;record.applied=nil;scheduleBoard()
    end)
  end
  record.applied=value
  if obj[prop]~=value then obj[prop]=value end
end
local function findScoreboardFrame()
  local ui=pg:FindFirstChild("InGameUI")
  local board=ui and ui:FindFirstChild("Scoreboard")
  return board and board:FindFirstChild("Frame")
end
refreshBoard=function()
  boardBusy=true
  local frame=findScoreboardFrame()
  for _,side in ipairs({"Home","Away"}) do
    local kit=effectiveKit(side)
    local team=frame and frame:FindFirstChild(side)
    local score=team and team:FindFirstChild("Score")
    local bg=team and team:FindFirstChild("ScoreBG")
    local logo=team and team:FindFirstChild("Logo")
    local i=kit and tonumber(kit.index)
    local colors=colorOK and type(teamColors)=="table" and kit and teamColors[kit.side]
    local color=colors and colors[i]
    if not kit or not team or not score or not bg or not logo or typeof(color)~="Color3"
      or not (score:IsA("ImageLabel") or score:IsA("ImageButton"))
      or not bg:IsA("GuiObject") or not (logo:IsA("ImageLabel") or logo:IsA("ImageButton")) then
      clearBoardSide(side)
    else
      local r=boardRecords[side]
      if r and (r.team~=team or r.bg~=bg) then clearBoardSide(side);r=nil end
      if not r then r={team=team,bg=bg,props={}};boardRecords[side]=r end
      local gradients=teamColors.Gradients and teamColors.Gradients[kit.side]
      local gradient=gradients and gradients[i]
      local nativeGradient
      for _,child in ipairs(bg:GetChildren()) do
        if child:IsA("UIGradient") and child~=r.ownGradient then nativeGradient=child;break end
      end
      if r.ownGradient and (r.ownGradient.Parent~=bg or nativeGradient or typeof(gradient)~="ColorSequence") then
        r.ownGradient:Destroy();r.ownGradient=nil
      end
      if typeof(gradient)=="ColorSequence" then
        if nativeGradient then
          boardProperty(r,"gradientColor",nativeGradient,"Color",gradient)
          boardProperty(r,"gradientEnabled",nativeGradient,"Enabled",true)
        else
          for _,key in ipairs({"gradientColor","gradientEnabled"}) do
            if r.props[key] then releaseBoardProperty(r.props[key]);r.props[key]=nil end
          end
          if not r.ownGradient then
            local g=Instance.new("UIGradient");g.Name="N29LocalJerseyGradient";g.Color=gradient
            r.ownGradient=g;g.Parent=bg
          else r.ownGradient.Color=gradient end
        end
        boardProperty(r,"background",bg,"BackgroundColor3",Color3.new(1,1,1))
      else
        if r.props.gradientColor then releaseBoardProperty(r.props.gradientColor);r.props.gradientColor=nil end
        boardProperty(r,"gradientEnabled",nativeGradient,"Enabled",false)
        boardProperty(r,"background",bg,"BackgroundColor3",color)
      end
      boardProperty(r,"scoreTint",score,"ImageColor3",color)
      boardProperty(r,"logoTint",logo,"ImageColor3",Color3.new(1,1,1))
      boardProperty(r,"logoImage",logo,"Image",type(kit.logo)=="string" and kit.logo~="" and kit.logo or "rbxassetid://115481297120173")
    end
  end
  boardBusy=false
end
local function refresh()
  for _,r in pairs(records) do schedule(r) end
  scheduleBoard()
end

-- Only observe the relevant scoreboard subtree, not all PlayerGui descendants.
local scoreUI, scoreBoard
local uiConns, boardConns = {}, {}
local function boardTreeChanged(obj)
  if boardBusy or obj.Name=="N29LocalJerseyGradient" then return end
  if obj:IsA("UIGradient") or obj.Name=="ScoreBG" or obj.Name=="Logo" or obj.Name=="Score"
      or obj.Name=="Frame" or obj.Name=="Home" or obj.Name=="Away" then scheduleBoard() end
end
local function bindBoard()
  local ui=pg:FindFirstChild("InGameUI")
  if ui~=scoreUI then
    disconnect(uiConns);scoreUI=ui
    if ui then
      connect(uiConns,ui.ChildAdded,function(obj) if obj.Name=="Scoreboard" then bindBoard() end end)
      connect(uiConns,ui.ChildRemoved,function(obj) if obj==scoreBoard then bindBoard() end end)
    end
  end
  local board=ui and ui:FindFirstChild("Scoreboard")
  if board~=scoreBoard then
    disconnect(boardConns);scoreBoard=board
    if board then
      connect(boardConns,board.DescendantAdded,boardTreeChanged)
      connect(boardConns,board.DescendantRemoving,boardTreeChanged)
    end
  end
  scheduleBoard()
end
local function stopRuntime()
  if not active then return end
  active=false
  disconnect(globals);disconnect(aiConns);disconnect(uiConns);disconnect(boardConns)
  boardBusy=true;clearBoardSide("Home");clearBoardSide("Away");boardBusy=false
  local keys={};for key in pairs(records) do table.insert(keys,key) end
  for _,key in ipairs(keys) do unwatch(key) end
end
local function startRuntime()
  connect(globals,pg.ChildAdded,function(obj) if obj.Name=="InGameUI" then bindBoard() end end)
  connect(globals,pg.ChildRemoved,function(obj) if obj==scoreUI then bindBoard() end end)
  local values=RS:FindFirstChild("GameValues")
  if values then
    for _,side in ipairs({"Home","Away"}) do
      local value=values:FindFirstChild(side.."Index")
      if value and value:IsA("ValueBase") then connect(globals,value.Changed,scheduleBoard) end
    end
  end
  connect(globals,Players.PlayerAdded,watch)
  connect(globals,Players.PlayerRemoving,unwatch)
  for _,p in ipairs(Players:GetPlayers()) do watch(p) end
  connect(globals,workspace.ChildAdded,function(obj) if obj.Name=="AI" then scheduleAI() end end)
  connect(globals,workspace.ChildRemoved,function(obj) if obj==aiRoot then scheduleAI() end end)
  syncAI();bindBoard()
end
return {start=startRuntime, refresh=refresh, stop=stopRuntime}

end
local runtime
local function update()
  if not active or not authorized() then return end
  if not effectiveKit("Home") and not effectiveKit("Away") then
    if runtime then runtime.stop();runtime=nil end
    return
  end
  if runtime then runtime.refresh();return end
  runtime=newRuntime()
  local worked,err=pcall(runtime.start)
  if not worked then
    runtime.stop();runtime=nil
    defaultEnabled=false;selected.Home=nil;selected.Away=nil
    warn("[BetterBLR Jerseys] "..tostring(err))
  end
end
function jersey.getDefault() return defaultEnabled end
function jersey.setDefault(on)
  defaultEnabled=defaultAvailable and on==true
  update()
end
function jersey.choices() return presets end
function jersey.get(side) return selected[side] end
function jersey.set(side,kit)
  if side~="Home" and side~="Away" then return end
  if kit~=nil and not table.find(presets,kit) then return end
  selected[side]=kit
  update()
end
function jersey.reset()
  defaultEnabled=false;selected.Home=nil;selected.Away=nil
  update()
end
function jersey.stop()
  if runtime then runtime.stop();runtime=nil end
end
function jersey.label(side)
  local kit=effectiveKit(side)
  return kit and kit.label..(defaultEnabled and " (Default)" or "") or "Original"
end
function jersey.status()
  return {active=runtime~=nil,default=defaultEnabled,Home=jersey.label("Home"),Away=jersey.label("Away")}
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
    local items={}
    for index,obj in ipairs(s.scroll:GetChildren()) do
        if obj:IsA("GuiObject") and not s.ours[obj] then
            table.insert(items,{object=obj,index=index,order=obj.LayoutOrder,original=obj.LayoutOrder})
        end
    end
    table.sort(items,function(a,b)
        if a.order==b.order then return a.index<b.index end
        return a.order<b.order
    end)
    local function anchor(names)
        for _,name in ipairs(names) do
            for i,item in ipairs(items) do
                if item.object.Name=="PSPlus" then break end
                if item.object.Name==name and item.object.Visible then return i end
            end
        end
    end
    local function insert(cut,rows)
        if #rows==0 then return true end
        if not cut then return false end
        local orders={}
        for i,item in ipairs(items) do orders[i]=item.order end
        local first,changes=slots(orders,cut,#rows)
        if not first then return false end
        for i,v in pairs(changes) do items[i].order=v end
        for i,row in ipairs(rows) do
            table.insert(items,cut+i,{object=row,order=first+i-1,added=true})
        end
        return true
    end
    local gfx=anchor(graphics)
    if not gfx then return false,"No visible graphics row before PSPlus" end
    s.after=items[gfx].object.Name
    if not insert(gfx,s.graphicsRows) then return false,"No free graphics layout range" end
    if #s.cosmeticRows>0 then
        local cut=anchor({"HideOthersCosmetics","CosmeticPhysics","AwakeningOutfit"})
        if not cut then cut=anchor(graphics) end
        if not cut then return false,"No visible cosmetics row" end
        -- If both groups share an anchor, keep them contiguous, graphics first.
        while items[cut+1] and items[cut+1].added do cut=cut+1 end
        if not insert(cut,s.cosmeticRows) then return false,"No free cosmetics layout range" end
    end
    for _,item in ipairs(items) do
        local obj=item.object
        if item.added then
            obj.LayoutOrder=item.order;obj.Parent=s.scroll
        elseif item.order~=item.original then
            s.orders[obj]={original=item.original,applied=item.order}
            obj.LayoutOrder=item.order
        end
    end
    return true
end

local function detach()
    local s = session
    session = nil
    if not s then return end
    if s.closePicker then s.closePicker() end
    disconnect(s.connections)
    release(s)
    for _, row in ipairs(s.rows) do row:Destroy() end
    if s.restoreTrainingLayout then s.restoreTrainingLayout() end
    restoreOrders(s)
end

-- Native creator tools: lazy initialization, existing permissions and controls.
-- No CC role grants, new remote calls, global hotkeys or match-time frame callbacks.
-- Private+ training: read-only, client-local visualizations. Never invoke an
-- ability, change goalkeeper/ball state, unlock access or send a remote.
local training={landing=false,metavision=false,trajectory=false,slot=0,status="Not initialized"}
do
    local RS,Knit,environment,shop
    local predictionConnections,markerConnections,aimConnections={}, {}, {}
    local yellow,expiry,path,label,aimTick
    local ballRef,balancing,legacy,advance,cameraController
    local previous,drawn
    local slots={"C","V","B"}
    local EPS=1e-6
    local function finite(v)
        return type(v)=="number" and v==v and math.abs(v)<1e7
    end
    local function vectorOK(v)
        return typeof(v)=="Vector3" and finite(v.X) and finite(v.Y) and finite(v.Z)
    end
    local function access()
        return active and authorized() and environment~=nil and
            (RunService:IsStudio() or (environment.mode=="Custom" and
                workspace:GetAttribute("CustomServerOwnerId")==player.UserId and shop and shop:HasGamepass("PSPlus")==true))
    end
    function training.prepare()
        if not active or not authorized() then return false end
        RS=game:GetService("ReplicatedStorage")
        environment=require(RS.Shared.environment)
        Knit=require(RS.Packages.Knit)
        shop=Knit.GetController("Shop")
        training.status=access() and "Private+ ready" or "Private+ ownership required"
        return access()
    end
    local function value(parent,name)
        local obj=parent and parent:FindFirstChild(name)
        return obj and obj.Value
    end
    local function ball()
        if not ballRef or not ballRef.Parent then ballRef=RS and RS:FindFirstChild("Football") end
        local b=ballRef and ballRef.Value
        return b and b:IsA("BasePart") and b.Parent and b or nil
    end
    -- Same mathematical landing estimate and bounds as native BallController:Predict.
    -- No state spoofing or interception of native calls.
    local function landingPoint(velocity,origin,gravity,mass)
        if not vectorOK(velocity) or not vectorOK(origin) then return nil end
        local g=gravity-(mass and (60+mass/20) or 75)
        if not finite(g) or g<=EPS then return nil end
        local discriminant=velocity.Y^2+2*g*origin.Y
        if discriminant<0 then return nil end
        local time=(velocity.Y+math.sqrt(discriminant))/g
        if not finite(time) or time<0 or time>20 then return nil end
        return Vector3.new(math.clamp(origin.X+velocity.X*time,-226,306),10,
            origin.Z+velocity.Z*time),time
    end
    local function clearYellow()
        disconnect(markerConnections)
        if expiry then task.cancel(expiry);expiry=nil end
        if yellow then yellow.Parent=nil end
    end
    function training.setLanding(on)
        if not on or not access() then
            training.landing=false;disconnect(predictionConnections);clearYellow()
            if yellow then yellow:Destroy();yellow=nil end
            return
        end
        if training.landing then return end
        local controller=Knit.GetController("BallController")
        local signal=controller and controller.BallService and controller.BallService.Prediction
        local assets=RS:FindFirstChild("Assets")
        local misc=assets and assets:FindFirstChild("Misc")
        local template=misc and misc:FindFirstChild("GkPredict")
        if not signal or not template or not template:IsA("BasePart") then
            training.status="Native prediction unavailable";warn("[BetterBLR Training] "..training.status);return
        end
        training.landing=true
        connect(predictionConnections,signal,function(velocity,origin)
            clearYellow()
            if not access() then training.setLanding(false);return end
            local char=player.Character
            local values=char and char:FindFirstChild("Values")
            local team=player.Team
            if not values or not team or (team.Name~="Home" and team.Name~="Away") then return end
            -- The real GK already receives the native marker. Never duplicate it.
            if value(values,"Goalie") and value(values,"IsInPenalty") then return end
            local b=ball()
            local pos,t=landingPoint(velocity,origin,workspace.Gravity,b and b.Mass)
            if not pos then return end
            if not yellow then
                yellow=template:Clone();yellow.Name="BetterBLR_TrainingLanding"
                yellow.Anchored=true;yellow.CanCollide=false;yellow.CanTouch=false;yellow.CanQuery=false
            end
            yellow.Position=pos;yellow.Parent=workspace
            -- One bounded expiration per prediction, plus immediate cleanup on
            -- new possession/ball replacement. No heartbeat for the marker.
            expiry=task.delay(math.max(1,math.min(8,t+.15)),function()
                expiry=nil;clearYellow()
            end)
            local ref=RS:FindFirstChild("Football")
            if ref then connect(markerConnections,ref:GetPropertyChangedSignal("Value"),clearYellow) end
            local held=b and b:FindFirstChild("OnPlayer")
            if held and held:IsA("BoolValue") then
                connect(markerConnections,held:GetPropertyChangedSignal("Value"),function()
                    if held.Value then clearYellow() end
                end)
            end
            for _,name in ipairs({"Goalie","IsInPenalty"}) do
                local flag=values:FindFirstChild(name)
                if flag and flag:IsA("BoolValue") then
                    connect(markerConnections,flag:GetPropertyChangedSignal("Value"),function()
                        if value(values,"Goalie") and value(values,"IsInPenalty") then clearYellow() end
                    end)
                end
            end
        end)
        connect(predictionConnections,player.CharacterRemoving,clearYellow)
        connect(predictionConnections,player:GetPropertyChangedSignal("Team"),clearYellow)
        training.status="Yellow landing enabled"
    end

    -- Bounded forward flight integration. The low-height drag and lift are
    -- derived from v484 DragBall; actual release animations, collisions and
    -- server forces are not simulated. This is a first-bounce estimate.
    local function flight(origin,vel,gravity)
        if not vectorOK(origin) or not vectorOK(vel) or not finite(gravity) or gravity<=0 then return nil end
        local x,y,z=origin.X,origin.Y,origin.Z
        local vx,vy,vz=vel.X,vel.Y,vel.Z
        local floor=9.5
        local dt=1/60
        local drag=.999
        local points={origin}
        for i=1,300 do
            if y<=18 then
                drag=drag-1/3000
                vx=vx*drag;vz=vz*drag
            end
            if y>8 and y<27 then vy=vy+1.3666667 end
            local nx=x+vx*dt
            local ny=y+vy*dt-.5*gravity*dt*dt
            local nz=z+vz*dt
            vy=vy-gravity*dt
            if ny<=floor and vy<0 then
                local f=math.clamp((y-floor)/math.max(y-ny,EPS),0,1)
                points[#points+1]=Vector3.new(x+(nx-x)*f,math.min(y,floor),z+(nz-z)*f)
                break
            end
            x,y,z=nx,ny,nz
            if i%3==0 or i==300 then points[#points+1]=Vector3.new(x,y,z) end
        end
        return #points>1 and points or nil
    end
    local function clearPath()
        previous=nil
        if path and drawn then path:Clear() end
        drawn=false
    end
    local function caption(text)
        if label and label.Text~=text then label.Text=text end
    end
    local function stopAim()
        if aimTick then aimTick:Disconnect();aimTick=nil end
        clearPath()
    end
    local function getAbility(slot)
        local gui=pg:FindFirstChild("InGameUI")
        local bottom=gui and gui:FindFirstChild("Bottom")
        local abilities=bottom and bottom:FindFirstChild("Abilities")
        local button=abilities and abilities:FindFirstChild(tostring(slot))
        local text=button and button:FindFirstChild("AbilityLabel")
        return button and button.Visible and text and text:IsA("TextLabel") and text.Text or nil
    end
    -- Read the game's already-rendered ability variant, not getKit() (some
    -- native kit getters mutate state). Unsupported/dash-only variants hide.
    local function shotProfile(style,name,char,slot)
        if style=="Nagi" then
            if slot==1 and name=="Trap Shot" and legacy.__trapped then return balancing.AirDribble,"add" end
            if slot==1 and name=="Breakdance Shot" and legacy.BlackholeTrap and char:GetAttribute("Trapped") then
                return balancing.NagiBreakdanceShot,"min"
            end
            if slot==3 and name=="Genius Shot" and not legacy.__trapped then return balancing.GeniusShot,"min" end
            if slot==3 and name=="Juggling Shot" and legacy.NagiJuggle then return balancing.NagiJugglingShot,"min" end
            if slot==3 and name=="I Am Nagi" then return balancing.JumpingTurn,"min" end
        elseif (style=="NEL Nagi" or style=="McNagi Fryshiro") and slot==1 and name=="Trap Shot" and char:GetAttribute("Trapped") then
            return balancing.TrapShot,"height"
        end
        return nil
    end
    local function velocityFor(profile,kind,aim,char)
        if not profile or not finite(profile.ShotPower) or profile.ShotPower<=0 then return nil end
        local power=profile.ShotPower
        if kind=="add" then
            if not vectorOK(profile.ShotTiltVector) then return nil end
            return (aim+profile.ShotTiltVector)*power
        elseif kind=="height" then
            if not finite(profile.ShotHeight) then return nil end
            return aim*power+Vector3.new(0,profile.ShotHeight,0)
        elseif kind=="min" then
            local tilt=profile.ShotTiltVector
            local min=vectorOK(tilt) and tilt.Y or .05
            local multiplier=advance.multiplier(char,"Shot")
            if not finite(multiplier) then return nil end
            power=power*multiplier*(char:GetAttribute("PredatorKrampus") and 1.2 or 1)
            return Vector3.new(aim.X,math.max(aim.Y,min),aim.Z)*power
        end
    end
    local function updateAim()
        if not access() then training.setTrajectory(false);return end
        local slot=training.slot
        if slot==0 then return end
        local name=getAbility(slot)
        local prefix="Training [L] "..slots[slot]..": "..(name or "-")
        local char=player.Character
        local team=player.Team
        local cam=workspace.CurrentCamera
        local values=char and char:FindFirstChild("Values")
        local b=ball()
        if not char or not cam or not team or (team.Name~="Home" and team.Name~="Away")
            or not b or b.Anchored or not value(values,"HasBall") then
            clearPath();caption(prefix.." | need ball");return
        end
        if (cameraController and cameraController.Cutscene) or player:GetAttribute("MVPPreviewActive") then
            clearPath();caption(prefix.." | paused");return
        end
        local style=value(player:FindFirstChild("PlayerStats"),"Style")
        local profile,kind=shotProfile(style,name,char,slot)
        if not profile then clearPath();caption(prefix.." | no model yet");return end
        local aim=cam.CFrame.LookVector
        local pos=b.Position
        local speed=velocityFor(profile,kind,aim,char)
        if not vectorOK(pos) or not vectorOK(speed) then clearPath();caption(prefix.." | unavailable");return end
        -- Do not call native ability methods or raycast the game every frame.
        -- Compare the actual inputs, so a stationary aim does not rebuild.
        local gravity=workspace.Gravity
        if previous and previous.ball==b and previous.name==name and previous.style==style
            and (previous.pos-pos).Magnitude<.35 and (previous.vel-speed).Magnitude<.65
            and math.abs(previous.gravity-gravity)<.05 then return end
        previous={ball=b,name=name,style=style,pos=pos,vel=speed,gravity=gravity}
        local points=flight(pos,speed,gravity)
        if not points then clearPath();caption(prefix.." | unavailable");return end
        if not path then
            path=Instance.new("WireframeHandleAdornment")
            path.Name="BetterBLR_TrainingTrajectory"
            path.Adornee=workspace.Terrain
            path.Color3=Color3.fromRGB(110,255,140)
            path.Thickness=2
            path.Parent=workspace.Terrain
        end
        path:Clear();path:AddPath(points,false);drawn=true
        caption(prefix.." | estimated")
    end
    function training.setTrajectory(on)
        if not on or not access() then
            training.trajectory=false;training.slot=0;stopAim();disconnect(aimConnections)
            if path then path:Destroy();path=nil end
            if label then label:Destroy();label=nil end
            balancing=nil;legacy=nil;advance=nil;cameraController=nil
            return
        end
        if training.trajectory then return end
        local ok,err=pcall(function()
            balancing=require(RS.AbilityBalancing)
            local controller=Knit.GetController("AbilityController")
            legacy=assert(controller and controller.legacy,"Native ability interface unavailable")
            advance=require(RS.Shared.AdvanceUbersRules)
            cameraController=Knit.GetController("CameraController")
        end)
        if not ok then training.status="Trajectory unavailable: "..tostring(err);warn("[BetterBLR Training] "..training.status);return end
        local UIS=game:GetService("UserInputService")
        training.trajectory=true
        label=Instance.new("TextLabel")
        label.Name="TrainingStatus";label.BackgroundTransparency=1
        label.BorderSizePixel=0;label.Font=Enum.Font.GothamMedium;label.TextSize=13
        label.TextColor3=Color3.fromRGB(160,255,179);label.TextStrokeTransparency=.45
        label.TextXAlignment=Enum.TextXAlignment.Left
        label.Size=UDim2.new(1,-16,0,22);label.Position=UDim2.fromOffset(8,24)
        label.Active=false;label.Selectable=false;label.Parent=marker
        caption("Training [L]: select ability")
        connect(aimConnections,UIS.InputBegan,function(input,processed)
            if processed or input.KeyCode~=Enum.KeyCode.L or UIS:GetFocusedTextBox() then return end
            if not access() then training.setTrajectory(false);return end
            training.slot=(training.slot+1)%4
            stopAim()
            if training.slot==0 then caption("Training [L]: off");return end
            updateAim()
            if not training.trajectory or training.slot==0 then return end
            -- Active only with a selected slot. Nothing connected at slot Off.
            local elapsed=0
            aimTick=RunService.Heartbeat:Connect(function(dt)
                elapsed=elapsed+dt
                if elapsed<1/15 then return end
                elapsed=0
                updateAim()
            end)
        end)
        connect(aimConnections,player.CharacterRemoving,function() clearPath() end)
        training.status="Trajectory ready (L)"
    end
    -- Private+ blue Metavision: independent of the equipped style, but do
    -- not draw a second blue path when the native passive already supplies one.
    local blueConnections,blueBallConnections={},{}
    local blueTick,blueLine,blueBall,blueData,blueLast
    local blueDrawn,blueStraight,blueDrift=false,false,0
    local nativeStyles={Loki=true,Nagi=true,Aiku=true,["Subzero Loki"]=true}
    local function nativeVision(char)
        local data=blueData and blueData.Data
        if not data or not data.Settings or not data.Settings.BallTrajectoryVision then return false end
        local styleSlots=data.StyleSlots
        local style=styleSlots and styleSlots[styleSlots.SlotEquipped]
        if not style then style=value(player:FindFirstChild("PlayerStats"),"Style") end
        return nativeStyles[style]==true or value(char:FindFirstChild("Values"),"Goalie")==true
    end
    local function clearBlue()
        if blueLine and blueDrawn then blueLine:Clear() end
        blueDrawn=false;blueLast=nil;blueStraight=false;blueDrift=0
    end
    local function stopBlueTick()
        if blueTick then blueTick:Disconnect();blueTick=nil end
        clearBlue()
    end
    local function blueEligible()
        return blueBall and blueBall.Parent==workspace and not blueBall.Anchored
            and not value(blueBall,"OnPlayer")
    end
    local function bluePoints(pos,vel,g)
        local x,y,z=pos.X,pos.Y,pos.Z
        local vx,vy,vz=vel.X,vel.Y,vel.Z
        local drag,dt=.999,1/60
        local points={pos}
        -- Native LandingMetavision integrates 180 fixed steps. Draw every
        -- third sample instead of building 181 vertices every render frame.
        for i=1,180 do
            x=x+vx*dt;y=y+vy*dt;z=z+vz*dt
            vy=vy-g*dt
            if y<=18 then drag=drag-1/3000;vx=vx*drag;vz=vz*drag end
            if y<27 and y>8 then vy=vy+1.3666667 end
            if i%3==0 or y<8 or i==180 then points[#points+1]=Vector3.new(x,y,z) end
            if y<8 then break end
        end
        return points
    end
    local function updateBlue(dt)
        if not training.metavision then return end
        if not access() then training.setMetavision(false);return end
        if not blueEligible() then stopBlueTick();return end
        local char=player.Character
        local human=char and char:FindFirstChildOfClass("Humanoid")
        local team=player.Team
        if not human or human.Health<=0 or not team or (team.Name~="Home" and team.Name~="Away")
            or nativeVision(char) or player:GetAttribute("MVPPreviewActive") then clearBlue();return end
        local pos,vel=blueBall.Position,blueBall.AssemblyLinearVelocity
        local gravity=workspace.Gravity
        if not vectorOK(pos) or not vectorOK(vel) or not finite(gravity) or gravity<=0
            or pos.Y<=9.5 or vel.Magnitude<=5 then clearBlue();return end
        -- Native straight-line fallback for prolonged non-ballistic motion.
        local old=blueLast
        if old and dt>0 and dt<.5 then
            local expected=old.pos+old.vel*dt+Vector3.new(0,-.5*gravity*dt*dt,0)
            local distance=(expected-old.pos).Magnitude
            if (pos-expected).Magnitude>distance+.1 then
                blueDrift=blueDrift+dt
                if blueDrift>1 then blueStraight=true end
            else blueDrift=math.max(0,blueDrift-dt) end
        end
        blueLast={pos=pos,vel=vel,gravity=gravity,straight=blueStraight}
        if old and old.straight==blueStraight and (old.pos-pos).Magnitude<.05
            and (old.vel-vel).Magnitude<.1 and math.abs(old.gravity-gravity)<.01 then return end
        if not blueLine then
            blueLine=Instance.new("WireframeHandleAdornment")
            blueLine.Name="BetterBLR_TrainingMetavision"
            blueLine.Adornee=workspace.Terrain
            blueLine.Color3=Color3.new(.0709392,.448295,.962051)
            blueLine.Thickness=3
            blueLine.Parent=workspace.Terrain
        end
        blueLine:Clear()
        if blueStraight then blueLine:AddLine(pos,pos+vel*10)
        else blueLine:AddPath(bluePoints(pos,vel,gravity),false) end
        blueDrawn=true
    end
    local function refreshBlueTick()
        if not training.metavision then return end
        if not access() then training.setMetavision(false);return end
        if not blueEligible() then stopBlueTick();return end
        if blueTick then return end
        local elapsed=0
        blueTick=RunService.Heartbeat:Connect(function(dt)
            elapsed=elapsed+dt
            if elapsed<1/15 then return end
            local interval=elapsed;elapsed=0
            updateBlue(interval)
        end)
        updateBlue(0)
    end
    local function bindBlueBall()
        stopBlueTick();disconnect(blueBallConnections)
        local b=ballRef and ballRef.Value
        blueBall=b and b:IsA("BasePart") and b or nil
        if not blueBall then return end
        connect(blueBallConnections,blueBall:GetPropertyChangedSignal("Parent"),refreshBlueTick)
        connect(blueBallConnections,blueBall:GetPropertyChangedSignal("Anchored"),refreshBlueTick)
        local onPlayer=blueBall:FindFirstChild("OnPlayer")
        if onPlayer and onPlayer:IsA("BoolValue") then
            connect(blueBallConnections,onPlayer:GetPropertyChangedSignal("Value"),refreshBlueTick)
        end
        refreshBlueTick()
    end
    function training.setMetavision(on)
        if not on or not access() then
            training.metavision=false
            stopBlueTick();disconnect(blueConnections);disconnect(blueBallConnections)
            if blueLine then blueLine:Destroy();blueLine=nil end
            blueBall=nil;blueData=nil
            return
        end
        if training.metavision then return end
        local ok,err=pcall(function()
            blueData=assert(require(RS.ClientModules.ClientGlobals).PlayerData,"Native player data unavailable")
            ballRef=assert(RS:FindFirstChild("Football"),"Football reference unavailable")
        end)
        if not ok then training.status="Metavision unavailable: "..tostring(err);warn("[BetterBLR Training] "..training.status);return end
        training.metavision=true
        connect(blueConnections,ballRef:GetPropertyChangedSignal("Value"),bindBlueBall)
        connect(blueConnections,player.CharacterRemoving,clearBlue)
        connect(blueConnections,player:GetPropertyChangedSignal("Team"),clearBlue)
        bindBlueBall()
        if training.metavision then training.status="Blue Metavision enabled" end
    end

    function training.stop()
        training.setLanding(false);training.setMetavision(false);training.setTrajectory(false)
        training.status="Disabled"
    end
end

local ccTools={state="Not initialized",stop=function() end}
do
local function loadMVPImplementation()
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local UIS = game:GetService("UserInputService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local ContentProvider = game:GetService("ContentProvider")
local AVATAR_PRELOAD_TIMEOUT = 12 -- seconds; only preview avatar assets, not the whole game
local lp = Players.LocalPlayer
local GENIUS = "NagiGeniusMVPCutscene"
local YUKI = "YukimiyaMVPCutscene"
local PREFIX = "[BetterBLR MVP] "
local function log(message) print(PREFIX .. tostring(message)) end
local function need(parent, name)
    local obj = parent and parent:FindFirstChild(name)
    assert(obj, "Missing " .. name .. " under " .. (parent and parent:GetFullName() or "nil"))
    return obj
end
local NAMES = {
    Home = {"Blue", "Black", "Manshine", "Bastard", "Ubers", "Arsenal", "Brazil", "White", "Real"},
    Away = {"Blue Lock U20 Alternate", "Red", "Japan", "Barcha", "PXG", "Nigeria", "Spain", "France", "England"}
}
local function installMVP(panel, packs, permitted)
    local function authorized() return permitted() end
    assert(authorized(), "Official private CC access required")
    local visitor = need(game:GetService("Teams"), "Visitor")
    local registry = require(RS.Shared.MVPCutscenes)
    local jerseys = require(RS.Shared.TeamJerseys)
    local utils = require(RS.Modules.CutsceneUtils)
    for _, key in ipairs({"RenderMVPPreviewSetup", "RenderMVPPreviewList", "AddButton", "AddHeader", "AddTextInput", "ClearTemplateRows", "Close"}) do
        assert(type(panel[key]) == "function", "Missing panel method: " .. key)
    end
    assert(type(packs.PreviewMVP) == "function", "PreviewMVP unavailable")
    assert(type(utils.PlayCutscene) == "function", "Cutscene player unavailable")
    local presets, kits = {}, {}
    for _,side in ipairs({"Home", "Away"}) do
        for index,kit in pairs(jerseys[side] or {}) do
            if type(kit) == "table" and type(kit.Shirt) == "string" and type(kit.Pants) == "string" then
                local key = side .. ":" .. tostring(index)
                local entry = {key=key, side=side, index=tostring(index), label=NAMES[side][tonumber(index)] or kit.Name or key, shirt=kit.Shirt, pants=kit.Pants}
                kits[key] = entry
                table.insert(presets, entry)
            end
        end
    end
    assert(#presets > 0, "No usable TeamJerseys presets")
    table.sort(presets, function(a,b)
        if a.side ~= b.side then return a.side == "Home" end
        local ai,bi = tonumber(a.index),tonumber(b.index)
        if ai and bi and ai ~= bi then return ai < bi end
        return a.index < b.index
    end)
    if type(panel.__N29MVPJerseysUninstall) == "function" then
        assert(panel.__N29MVPJerseysUninstall(), "Previous preview still running; close Eye Lab or finish playback, then run again")
        log("Previous version removed; installing replacement")
    end
    assert(not table.isfrozen(panel) and not table.isfrozen(packs) and not table.isfrozen(utils), "Native controllers are read-only")
    assert(type(packs.__GeniusPreviewDisarm) ~= "function" and type(utils.__GeniusMatchDisarm) ~= "function", "Remove standalone Genius QA first")
    local originalSetup, originalPreview = panel.RenderMVPPreviewSetup, packs.PreviewMVP
    local active, busy = true, false
    local cancelEditor, cancelEyeRender
    local selections = {}
    local setupWrapper, previewWrapper, uninstall
    local currentPage, currentId
    local function state(id)
        if not selections[id] then selections[id] = {main="original", guest="same", guestSlots={}, timing=id == GENIUS and "custom" or "native", seconds=id == GENIUS and 5.4 or 3, scoreMode="match", home=3, away=1} end
        return selections[id]
    end
    local function snapshot(s)
        local copy=table.clone(s)
        copy.guestSlots=table.clone(s.guestSlots)
        return copy
    end
    local function castSnapshot(cast)
        return {MainUsername=cast.MainUsername,TeammateUsernames=table.clone(cast.TeammateUsernames or {})}
    end
    local function kitLabel(key)
        if key == "same" then return "Same as main actor" end
        return kits[key] and kits[key].label or "Original avatar"
    end
    local function getCast(id)
        panel.MVPPreviewCast = panel.MVPPreviewCast or {}
        if type(panel.MVPPreviewCast[id]) ~= "table" then
            panel.MVPPreviewCast[id] = {MainUsername="", TeammateUsernames={"", "", "", ""}}
        end
        local cast = panel.MVPPreviewCast[id]
        if type(cast.TeammateUsernames) ~= "table" then cast.TeammateUsernames = {} end
        return cast
    end
-- The same cast field accepts a username, numeric outfit ID, or outfit:ID.
-- An explicit @ prefix always means a username, even if entirely numeric.
    local function trim(value)
        return type(value) == "string" and value:match("^%s*(.-)%s*$") or ""
    end
    local function parseActorInput(value)
        local input = trim(value)
        if input == "" then return "default", "" end
        if input:sub(1,1) == "@" then return "username", input:sub(2) end
        local explicit = input:lower():match("^outfit%s*:")
        local digits = explicit and input:lower():match("^outfit%s*:%s*(%d+)$") or input:match("^(%d+)$")
        if explicit or digits then
            local id = tonumber(digits)
            assert(id and id > 0 and id <= 9007199254740991 and id % 1 == 0, "Invalid outfit ID: " .. input)
            return "outfit", id
        end
        return "username", input
    end
    local function defaultOutfitKit()
-- No explicit kit selected: use the current game Home kit, never the
-- outfit's own clothes. Fall back to native Blue if no match kit exists.
        local values = RS:FindFirstChild("GameValues")
        local index = values and values:FindFirstChild("HomeIndex")
        local key = index and index:IsA("ValueBase") and ("Home:" .. tostring(index.Value)) or "Home:1"
        return kits[key] or kits["Home:1"] or presets[1]
    end
    local clothingTypes = {TShirt=true, Shirt=true, Pants=true, Jacket=true, Sweater=true,
        Shorts=true, LeftShoe=true, RightShoe=true, DressSkirt=true}
    local function dress(actor, kit)
        if not kit then return end
        local shirt, pants = actor:FindFirstChildOfClass("Shirt"), actor:FindFirstChildOfClass("Pants")
        if not shirt then shirt = Instance.new("Shirt"); shirt.Parent = actor end
        if not pants then pants = Instance.new("Pants"); pants.Parent = actor end
        shirt.ShirtTemplate, pants.PantsTemplate = kit.shirt, kit.pants
-- Avoid a classic T-shirt overlay obscuring the selected kit.
        for _,child in ipairs(actor:GetChildren()) do
            if child:IsA("ShirtGraphic") or (child:IsA("Accessory") and clothingTypes[child.AccessoryType.Name]) then
                child:Destroy()
            end
        end
    end
-- Fetch visual assets before the short cutscene begins. Roblox can still
-- stream texture mip levels according to its graphics/memory budget.
    local function preloadActors(actors)
        local assets, meshes, performanceMeshes, surfaces = {}, 0, 0, 0
        for _, actor in ipairs(actors) do
            for _, obj in ipairs(actor:GetDescendants()) do
                if obj:IsA("MeshPart") then
                    meshes = meshes + 1
                    local ok, fidelity = pcall(function() return obj.RenderFidelity end)
                    if ok and fidelity == Enum.RenderFidelity.Performance then
                        performanceMeshes = performanceMeshes + 1
                    end
                end
                if obj:IsA("SurfaceAppearance") then surfaces = surfaces + 1 end
                if obj:IsA("MeshPart") or obj:IsA("SpecialMesh") or obj:IsA("Decal")
                    or obj:IsA("Texture") or obj:IsA("Shirt") or obj:IsA("Pants")
                    or obj:IsA("ShirtGraphic") then
                    table.insert(assets, obj)
                end
            end
        end
        if #assets == 0 then return end
        local done, successful, failure = false, false, nil
        local failed = 0
        local started = os.clock()
        local gate=Instance.new("BindableEvent")
        local timedOut=false
        log("Preloading "..#assets.." avatar visual instances before cutscene")
        local worker=task.spawn(function()
            successful, failure = pcall(function()
                ContentProvider:PreloadAsync(assets, function(_, status)
                    if status ~= Enum.AssetFetchStatus.Success then failed=failed+1 end
                end)
            end)
            done=true
            if not timedOut then gate:Fire() end
        end)
        local timeout
        if not done then
            timeout=task.delay(AVATAR_PRELOAD_TIMEOUT,function()
                timedOut=true
                gate:Fire()
            end)
            gate.Event:Wait()
        end
        if timeout and not timedOut then pcall(task.cancel,timeout) end
        if timedOut and not done then pcall(task.cancel,worker) end
        gate:Destroy()
        if not done then
            warn(PREFIX .. "Avatar preload timed out; remaining assets may stream during playback")
        elseif not successful then
            warn(PREFIX .. "Avatar preload failed: " .. tostring(failure))
        else
            log(string.format("Avatar preload finished in %.2fs; %d failed asset requests", os.clock()-started, failed))
        end
        log(string.format("Mesh diagnostics: %d MeshParts, %d Performance LOD, %d SurfaceAppearance (streamed by Roblox)", meshes, performanceMeshes, surfaces))
-- Do not change protected render settings, textures, lighting or the live avatar.
    end
-- Default BLR MVPGoal animation, adapted from v483 CutsceneUtils with explicit
-- preview score inputs. Reuses the actual MVPCutsceneGoal UI and its assets.
    local Debris = game:GetService("Debris")
    local RunService = game:GetService("RunService")
    local function customNativeGoal(gui, name, home, away)
        local modules = RS.Modules.CutsceneUtils:FindFirstChild("MVPGoalUIs")
        local module = modules and modules:FindFirstChild(name)
        if module and module:IsA("ModuleScript") then
            return require(module)(gui, home, away)
        end
        local frame = need(gui,"Frame")
        local goal, sep = need(frame,"GoalText"), need(frame,"Separator")
        local left, right = need(sep,"Score1Frame"), need(sep,"Score2Frame")
        local a,b,c,d = need(left,"CurrentScore"),need(left,"NewScore"),need(right,"CurrentScore"),need(right,"NewScore")
        local goalPos, sepPos = goal.Position, sep.Position
        local goalOff = UDim2.new(goalPos.X.Scale,goalPos.X.Offset,-.5,0)
        local sepOff = UDim2.new(sepPos.X.Scale,sepPos.X.Offset,1.5,0)
        local center, above, below = UDim2.fromScale(.5,.5),UDim2.fromScale(.5,-.5),UDim2.fromScale(.5,1.5)
        local temporary, tweens = {}, {}
        local function own(obj) table.insert(temporary,obj); return obj end
        local function tween(obj, seconds, props, style, direction)
            local t=TweenService:Create(obj,TweenInfo.new(seconds,style or Enum.EasingStyle.Quad,direction or Enum.EasingDirection.Out),props)
            table.insert(tweens,t);t:Play();return t
        end
        local running = true
        local ok,err = xpcall(function()
            for _, name in ipairs({"ShineEffect","ShineOverlay"}) do local obj=goal:FindFirstChild(name); if obj then obj:Destroy() end end
            for _,obj in ipairs(frame:GetChildren()) do if obj.Name=="GoalAfterimage" or obj.Name=="GoalShadow" then obj:Destroy() end end
            for _,obj in ipairs(sep:GetChildren()) do if obj.Name=="Score1NewShadow" or obj.Name=="Score2NewShadow" then obj:Destroy() end end
            a.Text,c.Text="0","0"
            a.Position,b.Position,c.Position,d.Position=center,above,center,above
            a.TextTransparency,b.TextTransparency,c.TextTransparency,d.TextTransparency=0,0,0,0
            goal.Position,goal.ImageTransparency,sep.Position=goalOff,1,sepOff
            gui.Enabled=true
            tween(sep,.25,{Position=sepPos}).Completed:Wait()
            task.wait(.35)
            local entrance=tween(goal,.4,{Position=goalPos,ImageTransparency=0})
            local trails=true
            entrance.Completed:Connect(function() trails=false end)
            task.spawn(function()
                for _=1,16 do
                    if not running or not trails then break end
                    local copy=own(goal:Clone());copy.Name="GoalAfterimage";copy:ClearAllChildren()
                    copy.Position=goal.Position;copy.ImageTransparency=math.min(1,goal.ImageTransparency+.3)
                    copy.ZIndex=goal.ZIndex-1;copy.Parent=frame
                    tween(copy,.2,{ImageTransparency=1},Enum.EasingStyle.Linear)
                    Debris:AddItem(copy,.3);task.wait(.03)
                end
            end)
            local function flick(current,nextLabel,count)
                if count<=0 then return current end
-- Cap rolling steps for huge preview scores while preserving the final value.
                local steps=math.min(count,20)
                for i=1,steps do
                    nextLabel.Text=tostring(math.floor(i*count/steps+.5));nextLabel.Position=above
                    tween(nextLabel,.4/steps,{Position=center},Enum.EasingStyle.Linear)
                    tween(current,.4/steps,{Position=below},Enum.EasingStyle.Linear).Completed:Wait()
                    current,nextLabel=nextLabel,current
                end
                return current
            end
            local finalA,finalB=a,c
            local pending=2
            local rolled=Instance.new("BindableEvent")
            local rollError
            local rollA=task.spawn(function() local yes,res=pcall(flick,a,b,home);if yes then finalA=res else rollError=res end;pending=pending-1;if pending==0 then rolled:Fire() end end)
            local rollB=task.spawn(function() local yes,res=pcall(flick,c,d,away);if yes then finalB=res else rollError=res end;pending=pending-1;if pending==0 then rolled:Fire() end end)
            if pending>0 then
                local timedOut=false
                local timer=task.delay(4,function() timedOut=true;rolled:Fire() end)
                rolled.Event:Wait()
                if timedOut then
                    pcall(task.cancel,rollA);pcall(task.cancel,rollB)
                    rollError="Score roll timed out"
                else pcall(task.cancel,timer) end
            end
            rolled:Destroy()
            assert(not rollError,tostring(rollError))
            local function scoreShadow(label,holder,shadowName)
                local size=sep.AbsoluteSize
                local pos=(label.AbsolutePosition+label.AbsoluteSize*.5-sep.AbsolutePosition)/size
                local scale=label.AbsoluteSize/size
                local copy=own(label:Clone());copy.Name=shadowName;copy:ClearAllChildren()
                copy.AnchorPoint=Vector2.new(.5,.5);copy.Position=UDim2.fromScale(pos.X,pos.Y)
                copy.Size=UDim2.fromScale(scale.X,scale.Y);copy.TextTransparency=0;copy.ZIndex=holder.ZIndex-1;copy.Parent=sep
                local t=tween(copy,.6,{Size=UDim2.fromScale(scale.X*2.25,scale.Y*2.25),TextTransparency=1})
                Debris:AddItem(copy,.7);return t
            end
            scoreShadow(finalA,left,"Score1NewShadow")
            local shadow=scoreShadow(finalB,right,"Score2NewShadow")
            local copy=own(goal:Clone());copy.Name="GoalShadow";copy:ClearAllChildren()
            copy.AnchorPoint=goal.AnchorPoint;copy.Position=goal.Position;copy.Size=goal.Size;copy.ImageTransparency=0;copy.ZIndex=goal.ZIndex-1;copy.Parent=frame
            tween(copy,.6,{Size=UDim2.new(goal.Size.X.Scale*1.5,goal.Size.X.Offset*1.5,goal.Size.Y.Scale*1.5,goal.Size.Y.Offset*1.5),ImageTransparency=1})
            Debris:AddItem(copy,.7);shadow.Completed:Wait()
            local shine=own(Instance.new("UIGradient"));shine.Name="ShineEffect";shine.Color=ColorSequence.new(Color3.new(1,1,1))
            shine.Transparency=NumberSequence.new({NumberSequenceKeypoint.new(0,0),NumberSequenceKeypoint.new(.35,0),NumberSequenceKeypoint.new(.5,.7),NumberSequenceKeypoint.new(.65,0),NumberSequenceKeypoint.new(1,0)})
            shine.Rotation=75;shine.Offset=Vector2.new(-1,0);shine.Enabled=true;shine.Parent=goal
            tween(shine,.4,{Offset=Vector2.new(1,0)})
            task.delay(.2,function() if running and shine.Parent then tween(shine,.4,{Offset=Vector2.new(1,0)}) end end)
            task.wait(.15);tween(goal,1,{ImageTransparency=1},Enum.EasingStyle.Linear);task.wait(.55);shine:Destroy()
            tween(goal,.4,{Position=goalOff},Enum.EasingStyle.Quad,Enum.EasingDirection.In)
            local exit=tween(sep,.4,{Position=sepOff},Enum.EasingStyle.Quad,Enum.EasingDirection.In)
            tween(finalA,.4,{TextTransparency=1},Enum.EasingStyle.Quad,Enum.EasingDirection.Out)
            tween(finalB,.4,{TextTransparency=1},Enum.EasingStyle.Quad,Enum.EasingDirection.Out)
            exit.Completed:Wait()
        end,debug.traceback)
        running=false
        for _,t in ipairs(tweens) do pcall(function() t:Cancel() end) end
        for _,obj in ipairs(temporary) do pcall(function() obj:Destroy() end) end
        gui.Enabled=false;goal.Position=goalPos;goal.ImageTransparency=0;sep.Position=sepPos
        a.Position,b.Position,c.Position,d.Position=center,above,center,above
        a.TextTransparency,b.TextTransparency,c.TextTransparency,d.TextTransparency=0,0,0,0
        if not ok then error(err,0) end
    end
    -- Eye Lab: only temporary MVP actors and their native cutscene clones.
    -- Coordinates are offsets from the Bunny R6 reference, not absolute VFX positions.
    local eyePresets = {}
    local eyeReference = {L=Vector3.new(-.20,.12,-.62), R=Vector3.new(.20,.12,-.62)}
    local function eyeKey(input)
        local kind, value = parseActorInput(input)
        return kind .. ':' .. tostring(value):lower()
    end
    local function getEyePreset(input)
        local ok, key = pcall(eyeKey, input)
        return ok and eyePresets[key] or nil
    end
    local function eyeEditor(actor, input, contextOK)
        local key = eyeKey(input)
        local saved = eyePresets[key]
        local points = {L=saved and saved.L or eyeReference.L, R=saved and saved.R or eyeReference.R}
        local mirror, side, zoom = false, false, 1
        local connections, gui, result = {}, nil, nil
        local gate=Instance.new("BindableEvent")
        local function finish(value)
            if result then return end
            result=value;gate:Fire()
        end
        cancelEditor=function() finish("cancel") end
        local function connect(signal, fn)
            local c=signal:Connect(fn); table.insert(connections,c); return c
        end
        local function ui(class, parent, props)
            local x=Instance.new(class)
            for k,v in pairs(props or {}) do x[k]=v end
            x.Parent=parent; return x
        end
        local function round(x) return math.floor(x*1000+.5)/1000 end
        local function bound(p)
            return Vector3.new(round(math.clamp(p.X,-1.5,1.5)),round(math.clamp(p.Y,-1.2,1.2)),round(math.clamp(p.Z,-1.8,.6)))
        end
        local ok, err=xpcall(function()
            local head=need(actor,'Head')
            assert(head:IsA('BasePart'),'Preview head missing')
            gui=ui('ScreenGui',lp.PlayerGui,{Name='N29EyeLab',DisplayOrder=500,IgnoreGuiInset=true,ResetOnSpawn=false,ZIndexBehavior=Enum.ZIndexBehavior.Sibling})
            local shade=ui('Frame',gui,{Size=UDim2.fromScale(1,1),BackgroundColor3=Color3.new(0,0,0),BackgroundTransparency=.25,BorderSizePixel=0,Active=true})
            local frame=ui('Frame',shade,{AnchorPoint=Vector2.new(.5,.5),Position=UDim2.fromScale(.5,.5),Size=UDim2.fromOffset(490,568),BackgroundColor3=Color3.fromRGB(21,25,34),BorderSizePixel=0})
            ui('UICorner',frame,{CornerRadius=UDim.new(0,12)})
            local scale=ui('UIScale',frame,{Scale=1})
            local function resize()
                local sz=shade.AbsoluteSize
                scale.Scale=math.clamp(math.min((sz.X-16)/490,(sz.Y-16)/568),.35,1)
            end
            connect(shade:GetPropertyChangedSignal('AbsoluteSize'),resize); resize()
            local function label(text,x,y,w,h,size,color)
                return ui('TextLabel',frame,{Position=UDim2.fromOffset(x,y),Size=UDim2.fromOffset(w,h),BackgroundTransparency=1,Text=text,TextColor3=color or Color3.fromRGB(221,228,242),Font=Enum.Font.Gotham,TextSize=size or 14,TextXAlignment=Enum.TextXAlignment.Left,TextWrapped=true})
            end
            local function button(text,x,y,w,h,fn)
                local b=ui('TextButton',frame,{Position=UDim2.fromOffset(x,y),Size=UDim2.fromOffset(w,h),BackgroundColor3=Color3.fromRGB(43,52,68),BorderSizePixel=0,Text=text,TextColor3=Color3.new(1,1,1),TextSize=13,Font=Enum.Font.GothamMedium})
                ui('UICorner',b,{CornerRadius=UDim.new(0,6)}); connect(b.Activated,fn); return b
            end
            label('Eye Lab  /  experimental',14,8,462,30,20)
            label('Drag both markers onto the eyes. Side view adjusts depth.',14,40,462,28,13)
            local view=ui('ViewportFrame',frame,{Position=UDim2.fromOffset(14,75),Size=UDim2.fromOffset(462,300),BackgroundColor3=Color3.fromRGB(12,15,22),BorderSizePixel=0,Ambient=Color3.fromRGB(175,175,175),LightColor=Color3.fromRGB(255,255,255),LightDirection=Vector3.new(-1,-1,-1)})
            ui('UICorner',view,{CornerRadius=UDim.new(0,8)})
            local world=ui('WorldModel',view,{})
            for _,d in ipairs(actor:GetDescendants()) do
                if d:IsA('BasePart') then d.Anchored=true; d.CanCollide=false end
                if d:IsA('ParticleEmitter') or d:IsA('Trail') or d:IsA('Beam') then d.Enabled=false end
            end
            actor.Parent=world
            local hcf=head.CFrame
            local cam=ui('Camera',view,{FieldOfView=30}); view.CurrentCamera=cam
            local overlay=ui('Frame',view,{Size=UDim2.fromScale(1,1),BackgroundTransparency=1,Active=false,ClipsDescendants=true,ZIndex=5})
            local colors={L=Color3.fromRGB(255,93,111),R=Color3.fromRGB(69,218,255)}
            local markers, selected, drag={},'L',nil
            local readout=label('',14,419,462,42,12)
            local hint=label('Bunny R6 reference. Offsets only; not a VFX simulation.',14,463,462,25,12,Color3.fromRGB(165,177,198))
            local function camera()
                local dist=math.max(head.Size.Y,head.Size.X*.65)*3.5/zoom
                local dir=side and Vector3.new(dist,0,0) or Vector3.new(0,0,-dist)
                cam.CFrame=CFrame.lookAt(hcf:PointToWorldSpace(dir),hcf.Position,hcf.UpVector)
            end
            local function update()
                camera()
                local size=view.AbsoluteSize
                if size.X<1 or size.Y<1 then return end
                local tangent=math.tan(math.rad(cam.FieldOfView)*.5)
                for name,marker in pairs(markers) do
                    local q=cam.CFrame:PointToObjectSpace(hcf:PointToWorldSpace(points[name]))
                    local depth=-q.Z
                    marker.Visible=depth>.01
                    if depth>.01 then
                        marker.Position=UDim2.fromScale(.5+q.X/(2*depth*tangent*(size.X/size.Y)),.5-q.Y/(2*depth*tangent))
                    end
                    marker.ZIndex=name==selected and 8 or 7
                end
                local l,r=points.L,points.R
                readout.Text=string.format('L  %+.3f  %+.3f  %+.3f\nR  %+.3f  %+.3f  %+.3f   |   X / Y / Z',l.X,l.Y,l.Z,r.X,r.Y,r.Z)
            end
            local function setPoint(name,p)
                points[name]=bound(p)
                if mirror then local q=points[name]; points[name=='L' and 'R' or 'L']=Vector3.new(-q.X,q.Y,q.Z) end
                update()
            end
            for _,name in ipairs({'L','R'}) do
                local marker=ui('TextButton',overlay,{Size=UDim2.fromOffset(30,30),AnchorPoint=Vector2.new(.5,.5),BackgroundTransparency=.68,BackgroundColor3=colors[name],BorderSizePixel=0,Text=name,TextColor3=colors[name],TextSize=12,Font=Enum.Font.GothamBold,ZIndex=7})
                ui('UICorner',marker,{CornerRadius=UDim.new(1,0)})
                ui('UIStroke',marker,{Color=colors[name],Thickness=2})
                markers[name]=marker
                connect(marker.InputBegan,function(i)
                    if i.UserInputType==Enum.UserInputType.MouseButton1 or i.UserInputType==Enum.UserInputType.Touch then
                        selected=name;drag={name=name,input=i,kind=i.UserInputType};update()
                    end
                end)
            end
            local function move(input)
                if not drag then return end
                if drag.kind==Enum.UserInputType.Touch then if input~=drag.input then return end
                elseif input.UserInputType~=Enum.UserInputType.MouseMovement then return end
                local size=view.AbsoluteSize; if size.X<1 or size.Y<1 then return end
                local pos=Vector2.new(input.Position.X,input.Position.Y)-view.AbsolutePosition
                local nx,ny=2*pos.X/size.X-1,1-2*pos.Y/size.Y
                local t=math.tan(math.rad(cam.FieldOfView)*.5)
                local origin=hcf:PointToObjectSpace(cam.CFrame.Position)
                local ray=hcf:VectorToObjectSpace(cam.CFrame:VectorToWorldSpace(Vector3.new(nx*t*size.X/size.Y,ny*t,-1)))
                local current=points[drag.name]
                local denominator=side and ray.X or ray.Z
                if math.abs(denominator)<.00001 then return end
                local distance=((side and current.X or current.Z)-(side and origin.X or origin.Z))/denominator
                if distance<=0 then return end
                local p=origin+ray*distance
                setPoint(drag.name,side and Vector3.new(current.X,p.Y,p.Z) or Vector3.new(p.X,p.Y,current.Z))
            end
            connect(UIS.InputChanged,move)
            connect(UIS.InputEnded,function(i)
                if drag and (i==drag.input or (drag.kind==Enum.UserInputType.MouseButton1 and i.UserInputType==Enum.UserInputType.MouseButton1)) then drag=nil end
            end)
            local viewButton,mirrorButton,selectButton
            viewButton=button('View: front',14,383,108,29,function() side=not side;viewButton.Text=side and 'View: side' or 'View: front';update() end)
            mirrorButton=button('Mirror: off',128,383,105,29,function() mirror=not mirror;mirrorButton.Text=mirror and 'Mirror: on' or 'Mirror: off';if mirror then setPoint(selected,points[selected]) end end)
            selectButton=button('Select L / R',239,383,110,29,function() selected=selected=='L' and 'R' or 'L';update() end)
            button('Zoom −',355,383,58,29,function() zoom=math.max(.65,zoom-.15);update() end)
            button('Zoom +',418,383,58,29,function() zoom=math.min(2,zoom+.15);update() end)
            button('Depth −',14,493,100,28,function() setPoint(selected,points[selected]+Vector3.new(0,0,-.025)) end)
            button('Depth +',120,493,100,28,function() setPoint(selected,points[selected]+Vector3.new(0,0,.025)) end)
            button('Reset',226,493,100,28,function() points={L=eyeReference.L,R=eyeReference.R};update() end)
            button('Disable preset',332,493,144,28,function() finish('clear') end)
            button('Cancel',14,528,130,30,function() finish('cancel') end)
            local apply=button('Save for this avatar',150,528,326,30,function() finish('save') end)
            apply.BackgroundColor3=Color3.fromRGB(36,107,110)
            connect(view:GetPropertyChangedSignal('AbsoluteSize'),update);update()
            local function changed()
                if not contextOK() then finish("cancel") end
            end
            connect(lp:GetPropertyChangedSignal("Team"),changed)
            connect(lp.CharacterRemoving,function() finish("cancel") end)
            connect(lp:GetAttributeChangedSignal("MVPPreviewActive"),changed)
            connect(lp:GetAttributeChangedSignal("CanUseCCPanel"),changed)
            connect(workspace:GetAttributeChangedSignal("CustomServerOwnerId"),changed)
            connect(gui.Destroying,function() finish("cancel") end)
            if panel.Screen then
                connect(panel.Screen:GetPropertyChangedSignal("Enabled"),function()
                    if panel.Screen.Enabled then finish("cancel") end
                end)
            end
            local liveHum=lp.Character and lp.Character:FindFirstChildOfClass("Humanoid")
            if liveHum then connect(liveHum.Died,function() finish("cancel") end) end
            if not contextOK() then finish("cancel") end
            if not result then gate.Event:Wait() end
            if not contextOK() then result="cancel" end
        end,debug.traceback)
        cancelEditor=nil
        for _,c in ipairs(connections) do c:Disconnect() end
        gate:Destroy()
        if gui then gui:Destroy() end
        if not ok then error(err,0) end
        if result=='save' then
            eyePresets[key]={L=points.L,R=points.R}
            log(string.format('Eye Lab saved %s: L %.3f %.3f %.3f | R %.3f %.3f %.3f',key,points.L.X,points.L.Y,points.L.Z,points.R.X,points.R.Y,points.R.Z))
        elseif result=='clear' then eyePresets[key]=nil;log('Eye Lab cleared '..key) end
    end
    -- Recognize explicit eye anchors only. Never modify face/hair attachments.
    local function eyeSide(a, head)
        if not a:IsA('Attachment') or not a:IsDescendantOf(head) then return nil end
        local n=a.Name:lower():gsub('[^%a%d]','')
        if n=='lefteye' or n=='eyel' or n=='lefteyeattachment' or n:match('^redeyel') then return 'L' end
        if n=='righteye' or n=='eyer' or n=='righteyeattachment' or n:match('^redeyer') then return 'R' end
        local parent=a.Parent
        local group=parent and parent:IsA('Attachment') and parent.Name:lower()=='eyes'
        if n=='eye' or (group and n=='attachment') then
            local x=head.CFrame:PointToObjectSpace(a.WorldPosition).X
            if math.abs(x)>.04 then return x<0 and 'L' or 'R' end
        end
        return nil
    end
    local function startEyeCorrection(token, byIndex, contextOK, yukiSide, yukiDebug)
        local connections, tracked, models = {}, {}, {}
        local count, stopped = 0,false
        local function connect(sig,fn) local c=sig:Connect(fn);table.insert(connections,c);return c end
        local function consider(a,head,preset)
            if stopped or tracked[a] or not a:IsA('Attachment') or not a:IsDescendantOf(head) then return end
            if a:GetAttribute('N29EyeInherited')==token then return end
            local sideName=eyeSide(a,head)
            if not sideName then return end
            -- A recognized ancestor already carries its descendants along.
            local p=a.Parent
            while p and p~=head do
                if p:IsA('Attachment') and p:GetAttribute('N29EyeInherited')~=token and eyeSide(p,head) then return end
                p=p.Parent
            end
            local delta=preset[sideName]-eyeReference[sideName]
            tracked[a]={head=head,root=head,delta=delta,base=a.CFrame,last=nil,name=sideName}
            count=count+1
            log('Eye Lab anchor '..a.Name..' ['..sideName..']')
        end
        -- Yukimiya has a separate FakeHead under the native scene, not under the actor.
        -- Register only from AmendWelds for our exact tagged replacement actor.
        local function registerYukimiya(scene,model)
            if stopped or not contextOK() or not model or model:GetAttribute('N29EyeToken')~=token then return end
            if model==lp.Character or Players:GetPlayerFromCharacter(model) then return end
            local preset=byIndex[model:GetAttribute('N29EyeIndex')]
            local head=model:FindFirstChild('Head')
            local group=scene:FindFirstChild('CutsceneVFX')
            local fake=group and group:FindFirstChild('FakeHead')
            if not preset or not head or not head:IsA('BasePart') or not fake or not fake:IsA('BasePart') then
                log('Eye Lab Yukimiya: expected FakeHead or actor head unavailable');return
            end
            local anchor=fake:FindFirstChild('Attachment')
            local child=anchor and anchor:FindFirstChild('Attachment')
            if not anchor or not anchor:IsA('Attachment') or not child or not child:IsA('Attachment')
                or not anchor:FindFirstChildOfClass('ParticleEmitter') or not child:FindFirstChildOfClass('ParticleEmitter') then
                log('Eye Lab Yukimiya: unexpected radiation anchor layout');return
            end
            if tracked[anchor] then return end
            -- The authored anchor starts at X=-1.159, not the Bunny eye reference.
            -- For this specific scene only, use the absolute calibrated head-local point.
            -- Preserve native rotation, nested emitter spacing and animation of other properties.
            local sideName=yukiSide=='R' and 'R' or 'L'
            -- Move the entire anchored VFX carrier, not just its attachment. Existing
            -- LockedToPart particles can then follow the carrier as well as new particles.
            -- Disconnect only this scene's carrier weld so it cannot pull the actor.
            local d={head=head,root=fake,targetPoint=preset[sideName],name=sideName,external=true,frames=0,maxError=0,
                baseCarrier=fake.CFrame,baseAnchored=fake.Anchored,relativeRotation=head.CFrame.Rotation:Inverse()*fake.CFrame.Rotation,
                welds={},emitters={}}
            for _,w in ipairs(fake:GetChildren()) do
                if w:IsA('WeldConstraint') and (w.Part0==fake or w.Part1==fake) then
                    d.welds[w]=w.Enabled;w.Enabled=false
                end
            end
            fake.Anchored=true
            for _,a in ipairs({anchor,child}) do
                local emitter=a:FindFirstChildOfClass('ParticleEmitter')
                d.emitters[emitter]=emitter.ZOffset
                -- Native offsets are 2 and 1 studs. Use tiny depth separation instead.
                emitter.ZOffset=a==anchor and .025 or .015
                emitter:Clear()
            end
            if yukiDebug then
                local marker=Instance.new('SphereHandleAdornment')
                marker.Name='N29EyeTarget';marker.Adornee=head;marker.CFrame=CFrame.new(d.targetPoint)
                marker.Radius=.045;marker.Color3=Color3.fromRGB(70,255,160);marker.AlwaysOnTop=true
                marker.ZIndex=5;marker.Transparency=.1;marker.Parent=head;d.marker=marker
            end
            -- Establish the corrected initial transform before native playback starts.
            local initialRotation=head.CFrame.Rotation*d.relativeRotation
            fake.CFrame=CFrame.new(head.CFrame:PointToWorldSpace(d.targetPoint)-initialRotation:VectorToWorldSpace(anchor.Position))*initialRotation
            tracked[anchor]=d
            count=count+1
            log('Eye Lab Yukimiya: carrier registered ['..sideName..']; render depth 2/1 -> .025/.015; debug '..tostring(yukiDebug==true))
        end
        local function watch(model)
            if stopped or models[model] or not model:IsA('Model') or model:GetAttribute('N29EyeToken')~=token then return end
            if model==lp.Character or Players:GetPlayerFromCharacter(model) then return end
            local preset=byIndex[model:GetAttribute('N29EyeIndex')]
            local head=model:FindFirstChild('Head')
            if not preset or not head or not head:IsA('BasePart') then return end
            models[model]=true
            connect(head.DescendantAdded,function(a)
                if a:IsA('Attachment') then task.defer(function() if contextOK() then consider(a,head,preset) end end) end
            end)
            for _,a in ipairs(head:GetDescendants()) do consider(a,head,preset) end
        end
        -- CutsceneUtils clones staged actors into workspace before transferring VFX.
        -- The attributes follow those clones; unrelated characters are never selected.
        connect(workspace.ChildAdded,function(model) if contextOK() then watch(model) end end)
        local function update()
            if stopped or not contextOK() then return end
            for a,d in pairs(tracked) do
                if not a.Parent or not a:IsDescendantOf(d.root) then
                    if d.external then
                        log(string.format('Eye Lab Yukimiya: anchor removed after %d corrected frames | max immediate error %.4f',d.frames,d.maxError))
                        if d.marker then d.marker:Destroy() end
                    end
                    tracked[a]=nil
                elseif d.head:IsDescendantOf(workspace) and d.root:IsDescendantOf(workspace) then
                    if d.external then
                        -- Native Moonlite can animate the attachment itself. Keep its local
                        -- CFrame intact and solve the carrier transform around that anchor.
                        local headCF=d.head.CFrame
                        local desired=headCF:PointToWorldSpace(d.targetPoint)
                        local rotation=headCF.Rotation*d.relativeRotation
                        local origin=desired-rotation:VectorToWorldSpace(a.Position)
                        if not d.reported then
                            d.reported=true
                            local before=headCF:PointToObjectSpace(a.WorldPosition)
                            log(string.format('Eye Lab Yukimiya: before %.3f %.3f %.3f -> target %.3f %.3f %.3f',before.X,before.Y,before.Z,d.targetPoint.X,d.targetPoint.Y,d.targetPoint.Z))
                        end
                        d.root.CFrame=CFrame.new(origin)*rotation
                        for emitter,oldZ in pairs(d.emitters) do
                            if emitter.Parent then emitter.ZOffset=emitter.Parent==a and .025 or .015 end
                        end
                        d.frames=d.frames+1
                        local actual=headCF:PointToObjectSpace(a.WorldPosition)
                        local errorStuds=(actual-d.targetPoint).Magnitude
                        d.maxError=math.max(d.maxError,errorStuds)
                        if d.frames==1 or d.frames==30 or d.frames==90 then
                            log(string.format('Eye Lab Yukimiya: carrier frame %d actual %.3f %.3f %.3f | error %.4f studs',d.frames,actual.X,actual.Y,actual.Z,errorStuds))
                        end
                    else
                        local current=a.CFrame
                        if not d.last or current~=d.last then d.base=current end
                        local parent=a.Parent
                        local parentCF=parent:IsA('Attachment') and parent.WorldCFrame or (parent:IsA('BasePart') and parent.CFrame or nil)
                        if parentCF then
                            local localDelta=parentCF:VectorToObjectSpace(d.head.CFrame:VectorToWorldSpace(d.delta))
                            local target=d.base+localDelta
                            if current~=target then a.CFrame=target end
                            d.last=a.CFrame
                        end
                    end
                end
            end
        end
        -- Only the recognized attachment set is processed, never the whole scene per frame.
        local renderName='N29EyeLab_'..token
        RunService:BindToRenderStep(renderName,Enum.RenderPriority.Last.Value+1,update)
        return function()
            if stopped then return end
            stopped=true;RunService:UnbindFromRenderStep(renderName)
            for _,c in ipairs(connections) do c:Disconnect() end
            for a,d in pairs(tracked) do
                if d.external then
                    log(string.format('Eye Lab Yukimiya: %d corrected frames | max immediate error %.4f',d.frames,d.maxError))
                    if d.marker then pcall(function() d.marker:Destroy() end) end
                    for emitter,z in pairs(d.emitters) do pcall(function() if emitter.Parent then emitter.ZOffset=z end end) end
                    -- Native cleanup normally destroys this private scene first. If it
                    -- survives an error, restore the original carrier/weld properties.
                    pcall(function()
                        if d.root.Parent then
                            d.root.CFrame=d.baseCarrier;d.root.Anchored=d.baseAnchored
                            for w,enabled in pairs(d.welds) do if w.Parent then w.Enabled=enabled end end
                        end
                    end)
                else
                    pcall(function() if a.Parent and a.CFrame==d.last then a.CFrame=d.base end end)
                end
            end
            log('Eye Lab: '..count..' recognized attachment(s) during this preview'..(count==0 and ' | no supported eye anchors found' or ''))
        end, registerYukimiya
    end
    local function runPreview(id, cast, selection, editEyes)
        if busy or not active or not authorized() or lp.Team~=visitor or lp:GetAttribute("MVPPreviewActive") then return end
        busy = true
        local actors = {}
        local stopEyes, registerYukimiya
        local originalAmend, amendWrapper
        local previousFlag, oldVolume, ost, lightingStarted, attempted
        local originalPlay, originalGoal, playWrapper, goalWrapper
        local sceneName, sceneActive, scoreShown, matched = nil, false, false, false
        local scoreRunning = false
        local scoreDone=Instance.new("BindableEvent")
        local descriptions,descCopies={},{}
        local ok, err = xpcall(function()
            assert(authorized() and lp.Team == visitor, "Return to your own Customs lobby/Visitor team")
            assert(not lp:GetAttribute("MVPPreviewActive"), "Another preview is active")
            local char = assert(lp.Character, "Character not loaded")
            local root = need(char, "HumanoidRootPart")
            local hum = assert(char:FindFirstChildOfClass("Humanoid"), "Missing Humanoid")
            local values = need(char, "Values")
            local inCutscene = need(values, "InCutscene")
            local function ready()
                assert(active and authorized() and lp.Team == visitor, "Preview context changed")
                assert(lp.Character == char and hum.Health > 0 and not char:GetAttribute("CutsceneChar") and not inCutscene.Value and not lp:GetAttribute("MVPPreviewActive"), "Character busy or changed")
                assert(not need(values,"HasBall").Value and not need(values,"Goalie").Value, "Leave ball/goalkeeper state first")
            end
            ready()
            local effectFn, effect
            if not editEyes then
            effect = need(need(RS.Effects, "MVPCutscenes"), id)
            if id ~= GENIUS then
                effectFn = require(effect)
                assert(type(effectFn) == "function", "Invalid native effect")
            else
                need(need(RS.Assets, "MoonCutsceneFiles"), GENIUS)
                for _,name in ipairs({"LightingConfig","CodeEvents","SoundEvents"}) do need(effect,name) end
            end
            end
            local mainKit=kits[selection.main]
            if not mainKit and parseActorInput(cast.MainUsername)=="outfit" then mainKit=defaultOutfitKit() end
            local function guestKit(i)
                local choice=selection.guestSlots[i] or selection.guest
                return choice=="same" and mainKit or kits[choice]
            end
            local function createActor(username, kit)
                ready()
                local old = char.Archivable
                char.Archivable = true
                local cloned, actor = pcall(function() return char:Clone() end)
                char.Archivable = old
                assert(cloned and actor, "Clone failed: " .. tostring(actor))
                table.insert(actors, actor)
-- Stage outside the 3D world; keep parent for effects that check Char.Parent.
                actor.Parent = RS
                for _,d in ipairs(actor:GetDescendants()) do
                    if d:IsA("BaseScript") then d:Destroy() end
                end
                local actorHum = assert(actor:FindFirstChildOfClass("Humanoid"), "Clone missing Humanoid")
                local source, value = parseActorInput(username)
                if source ~= "default" then
                    local cacheKey=source..":"..tostring(value):lower()
                    if source=="outfit" then kit=kit or defaultOutfitKit() end
                    local cached=descriptions[cacheKey]
                    if not cached then
                        local fetched,result=pcall(function()
                            if source=="outfit" then return Players:GetHumanoidDescriptionFromOutfitIdAsync(value) end
                            return Players:GetHumanoidDescriptionFromUserId(Players:GetUserIdFromNameAsync(value))
                        end)
                        assert(fetched and typeof(result)=="Instance" and result:IsA("HumanoidDescription"),
                            "Could not load "..source.." "..tostring(value)..": "..tostring(result))
                        cached=result;descriptions[cacheKey]=cached
                    end
                    ready()
                    local description=cached:Clone()
                    table.insert(descCopies,description)
                    if kit then
-- Strip outfit clothing before applying; template content IDs
-- from TeamJerseys are applied directly to Shirt/Pants below.
                        description.Shirt, description.Pants, description.GraphicTShirt = 0, 0, 0
                        local filtered, filterError = pcall(function()
                            local accessories = description:GetAccessories(true)
                            local kept = {}
                            for _, entry in ipairs(accessories) do
                                if not clothingTypes[entry.AccessoryType.Name] then table.insert(kept, entry) end
                            end
                            description:SetAccessories(kept, true)
                        end)
                        if not filtered then warn(PREFIX .. "Accessory filter: " .. tostring(filterError)) end
                    end
-- The clone can contain accessories added outside the description system.
-- Remove only from this temporary actor, never the live player.
                    local applied, why = pcall(function()
                        actorHum:RemoveAccessories()
                        for _, child in ipairs(actor:GetDescendants()) do
                            if child.Parent and child:IsA("Accoutrement") then
                                child:Destroy()
                            end
                        end
-- Reset reconciles the entire appearance, not just differences
-- against the cached description inherited from the clone.
                        local hasAsync, resetAsync = pcall(function() return actorHum.ApplyDescriptionResetAsync end)
                        if hasAsync and type(resetAsync) == "function" then
                            resetAsync(actorHum, description)
                        else
                            actorHum:ApplyDescriptionReset(description)
                        end
                    end)
                    description:Destroy()
                    assert(applied, "Could not reset/apply " .. source .. " " .. tostring(value) .. ": " .. tostring(why))
                    log("Clean appearance loaded: " .. tostring(#actorHum:GetAccessories()) .. " accessories before jersey filter")
                    actor.Name = source == "outfit" and ("Outfit_" .. tostring(value)) or value
                    log("Loaded " .. source .. " " .. tostring(value) .. (kit and (" | Jersey: " .. kit.label) or ""))
                end
                ready()
                dress(actor, kit) -- AFTER appearance loading; selected jersey always wins.
                need(actor, "HumanoidRootPart").Anchored = true
                return actor
            end
            local actor = createActor(cast.MainUsername, mainKit)
            if editEyes then
                preloadActors(actors)
                ready()
                eyeEditor(actor,cast.MainUsername,function() return active and authorized() and lp.Team==visitor and lp.Character==char and hum.Health>0 and not lp:GetAttribute("MVPPreviewActive") end)
                return
            end
            local guests = {}
            if id ~= GENIUS and id ~= YUKI then
                for i=1,4 do guests[i] = createActor(cast.TeammateUsernames[i], guestKit(i)) end
            end
            preloadActors(actors)
            ready()
            local spawn = workspace:FindFirstChild("BallSpawn")
            actor:PivotTo(spawn and spawn:IsA("BasePart") and spawn.CFrame * CFrame.new(0,2,0) or root.CFrame)
            ready()
            ost = need(need(SoundService,"SoundGroup"),"OST")
            oldVolume = ost.Volume
            previousFlag = lp:GetAttribute("MVPPreviewActive")
            lp:SetAttribute("MVPPreviewActive", true)
            attempted = true
            log("Preview: " .. id .. " | main: " .. kitLabel(selection.main) .. " | guests: " .. kitLabel(selection.guest))
            local eyeToken=game:GetService('HttpService'):GenerateGUID(false)
            local byIndex={}
            for index,obj in ipairs(actors) do
                local input=index==1 and cast.MainUsername or cast.TeammateUsernames[index-1]
                local preset=getEyePreset(input)
                if preset then
                    byIndex[index]=preset
                    obj:SetAttribute('N29EyeToken',eyeToken);obj:SetAttribute('N29EyeIndex',index)
                    local originalHead=obj:FindFirstChild('Head')
                    if originalHead then
                        for _,a in ipairs(originalHead:GetDescendants()) do
                            if a:IsA('Attachment') then a:SetAttribute('N29EyeInherited',eyeToken) end
                        end
                    end
                end
            end
            if next(byIndex) then
                stopEyes,registerYukimiya=startEyeCorrection(eyeToken,byIndex,function() return active and authorized() and lp.Team==visitor and lp:GetAttribute('MVPPreviewActive')==true end,selection.yukiSide,selection.yukiDebug)
                cancelEyeRender=stopEyes
            elseif id==YUKI then
                log('Eye Lab Yukimiya: no saved eye preset for this actor; calibrate and save first')
            end
-- Scoped to this exact temporary actor and its native scene invocation.
-- Restore both methods after playback, even if the effect errors.
            originalPlay, originalGoal = utils.PlayCutscene, utils.MVPGoal
            assert(type(originalGoal) == "function", "Native MVPGoal unavailable")
            goalWrapper = function(name, ...)
                if not sceneActive or name ~= sceneName or not lp:GetAttribute("MVPPreviewActive") or not authorized() or lp.Team ~= visitor then
                    return originalGoal(name, ...)
                end
                if selection.timing == "hidden" then return end
                if scoreShown then return end
                scoreShown = true
                local gui = lp.PlayerGui:FindFirstChild("MVPCutsceneGoal")
                if not gui then warn(PREFIX .. "Native score UI unavailable"); return end
                local extra = table.pack(...)
                scoreRunning = true
                local success, reason = xpcall(function()
                    if selection.scoreMode == "match" then
                        return originalGoal(name, table.unpack(extra,1,extra.n))
                    end
                    return customNativeGoal(gui, name, selection.home, selection.away)
                end, debug.traceback)
                scoreRunning = false
                pcall(function() scoreDone:Fire() end)
                if not success then warn(PREFIX .. tostring(reason)) end
            end
            playWrapper = function(first, ...)
                local config
                if type(first) == "table" and first.Character == actor then
                    config = table.clone(first)
                elseif first == actor then
                    local replacements, name, events, length, subtitles, sounds = ...
-- Same positional compatibility as v480/v483 resolveCutsceneConfig.
                    if type(length) == "table" and subtitles == nil then subtitles,length=length,nil end
                    config = {Character=actor, CharsToReplace=replacements, MoonFileName=name, CodeEvents=events, Length=length, Subtitles=subtitles, SoundCues=sounds}
                else
                    return originalPlay(first, ...)
                end
                if not authorized() or lp.Team ~= visitor or not lp:GetAttribute("MVPPreviewActive") then
                    return originalPlay(first,...)
                end
                matched = true
                sceneName, sceneActive, scoreShown = config.MoonFileName, true, false
                if selection.timing == "hidden" then config.GoalFrame = nil
                elseif selection.timing == "custom" then
                    config.GoalFrame = math.max(0,math.floor(selection.seconds*60+.5))
                    if type(config.Length)=="number" and selection.seconds>=config.Length then
                        warn(PREFIX .. "Score cue is at/after scene end; it may not appear")
                    end
                end
                if selection.timing == "native" and selection.scoreMode == "custom" and config.GoalFrame == nil then
                    warn(PREFIX .. "No native scoreboard cue for this MVP. Choose Custom timing to show a score.")
                end
                log("Score cue: "..tostring(config.GoalFrame).." | mode: "..selection.timing.." | score: "..selection.scoreMode)
                if id==YUKI and sceneName==YUKI and registerYukimiya and type(utils.AmendWelds)=='function' then
                    originalAmend=utils.AmendWelds
                    amendWrapper=function(scene,model,name,...)
                        local results=table.pack(originalAmend(scene,model,name,...))
                        if sceneActive and name=='Rekysui' and model and model:GetAttribute('N29EyeToken')==eyeToken then
                            local success,why=pcall(registerYukimiya,scene,model)
                            if not success then warn(PREFIX..'Eye Lab Yukimiya: '..tostring(why)) end
                        end
                        return table.unpack(results,1,results.n)
                    end
                    utils.AmendWelds=amendWrapper
                end
                local results = table.pack(xpcall(function() return originalPlay(config) end,debug.traceback))
                if amendWrapper and utils.AmendWelds==amendWrapper then utils.AmendWelds=originalAmend end
                sceneActive = false
                if not results[1] then error(results[2],0) end
                return table.unpack(results,2,results.n)
            end
            utils.PlayCutscene, utils.MVPGoal = playWrapper, goalWrapper
            if id == GENIUS then
                local config = {Character=actor, CharsToReplace={Rekysui=actor}, MoonFileName=GENIUS, CodeEvents=effect.CodeEvents, SoundCues=effect.SoundEvents, Length=8.65, Subtitles={}}
                local goals = RS:FindFirstChild("Goals")
                if goals and goals:FindFirstChild("Home") and goals:FindFirstChild("Away") and lp.PlayerGui:FindFirstChild("MVPCutsceneGoal") then
                    config.GoalFrame = 324 -- 5.40 seconds at 60 fps
                end
                lightingStarted = true
                utils.ChangeLighting(effect.LightingConfig)
                ost.Volume = 0
                utils.PlayCutscene(config)
            else
-- Normal MVP effect, with exactly the same Char/Teammates contract as native preview.
                effectFn({Char=actor, Teammates=guests})
            end
            if not matched then warn(PREFIX .. "This MVP did not use the shared cutscene player; custom scoreboard controls may not apply") end
        end, debug.traceback)
        sceneActive = false
        if amendWrapper and utils.AmendWelds==amendWrapper then utils.AmendWelds=originalAmend end
        if stopEyes then pcall(stopEyes) end
        cancelEyeRender=nil
        if playWrapper and utils.PlayCutscene == playWrapper then utils.PlayCutscene = originalPlay end
        if goalWrapper and utils.MVPGoal == goalWrapper then utils.MVPGoal = originalGoal end
-- Let the native scoreboard finish its exit before allowing another preview.
        if scoreRunning then
            -- Native score animations run on their own task; stop waiting after a bounded exit window.
            local timedOut=false
            local timer=task.delay(12,function() timedOut=true;scoreDone:Fire() end)
            scoreDone.Event:Wait()
            if not timedOut then pcall(task.cancel,timer) end
            if timedOut then warn(PREFIX.."Native scoreboard exit did not finish within 12 seconds") end
        end
        -- A late native scoreboard callback may still finish after the timeout.
        pcall(function() scoreDone:Destroy() end)
        for _,desc in pairs(descriptions) do pcall(function() desc:Destroy() end) end
        for _,desc in ipairs(descCopies) do pcall(function() desc:Destroy() end) end
        if lightingStarted then pcall(function() utils.ChangeLighting(RS.Assets.MainLighting) end) end
        if attempted then
            lp:SetAttribute("MVPPreviewActive", previousFlag)
            if ost and oldVolume ~= nil then ost.Volume = oldVolume end
        end
        for _,actor in ipairs(actors) do pcall(function() actor:Destroy() end) end
        busy = false
        if ok then log(editEyes and "Eye Lab closed; temporary actor removed" or "Preview returned; temporary actors removed")
        else
            warn(PREFIX .. tostring(err))
            if attempted then warn(PREFIX .. "If native playback left camera or UI stuck, rejoin before retrying") end
        end
    end
-- Only native CC-panel calls with the actual stored cast are eligible.
    previewWrapper = function(self, id, cast, ...)
        if type(cast)~="table" or not panel.MVPPreviewCast or cast~=panel.MVPPreviewCast[id] then
            return originalPreview(self,id,cast,...)
        end
        if not active or not authorized() or lp.Team~=visitor then return end
        local s = state(id)
        local hasGuestOverrides=next(s.guestSlots)~=nil
        local hasExplicitActor = trim(cast.MainUsername) ~= ""
        local hasEyePreset=getEyePreset(cast.MainUsername)~=nil
        for i=1,4 do
            if trim((cast.TeammateUsernames or {})[i]) ~= "" then hasExplicitActor = true end
            if getEyePreset((cast.TeammateUsernames or {})[i]) then hasEyePreset=true end
        end
-- Explicit usernames also use the clean appearance loading path.
        if not hasExplicitActor and not hasEyePreset and id ~= GENIUS and id ~= YUKI and s.timing == "native" and s.scoreMode == "match" and s.main == "original" and not hasGuestOverrides and (s.guest == "same" or s.guest == "original") then
            return originalPreview(self,id,cast,...)
        end
        return runPreview(id,castSnapshot(cast),snapshot(s))
    end
    local guestMenu
    local function openPicker(id, target)
        if not active or not authorized() then return end
        currentPage, currentId = "picker", id
        panel:ClearTemplateRows()
        panel.PublicPanel.HeaderText.TextLabel.Text = "MVP Jersey Picker"
        panel:AddButton("Back", "Back", function() if tonumber(target) then guestMenu(id) else panel:RenderMVPPreviewSetup(id) end end)
        local index=tonumber(target)
        local s=state(id)
        panel:AddHeader(index and ("Guest "..index.." Jersey") or (target=="main" and "Main Actor Jersey" or "Guest Jersey Default"))
        local function choice(key,label)
            local current=index and (s.guestSlots[index] or "group") or s[target]
            panel:AddButton("N29Jersey_"..key,(current==key and "[Selected] " or "")..label,function()
                if not active or not authorized() then return end
                if index then s.guestSlots[index]=key~="group" and key or nil else s[target]=key end
                if index then guestMenu(id) else panel:RenderMVPPreviewSetup(id) end
            end)
        end
        if index then choice("group","Use guest jersey default") end
        if target=="guest" or index then choice("same","Same as main actor") end
        choice("original","Original avatar / outfit ID uses Home kit")
        for _,side in ipairs({"Home","Away"}) do
            panel:AddHeader(side .. " kits")
            for _,kit in ipairs(presets) do if kit.side == side then choice(kit.key,kit.label) end end
        end
    end
    guestMenu=function(id)
        if not active or not authorized() then return end
        currentPage,currentId="guests",id
        local s=state(id)
        panel:ClearTemplateRows()
        panel.PublicPanel.HeaderText.TextLabel.Text="MVP Guest Jerseys"
        panel:AddButton("Back","Back",function() panel:RenderMVPPreviewSetup(id) end)
        panel:AddHeader("Individual guest jerseys")
        for i=1,4 do
            local index=i
            local key=s.guestSlots[index]
            panel:AddButton("N29GuestKit"..index,"Guest "..index..": "..(key and kitLabel(key) or "Group default"),function()
                openPicker(id,tostring(index))
            end)
        end
        panel:AddButton("N29ClearGuestKits","Reset individual guest jerseys",function()
            table.clear(s.guestSlots);guestMenu(id)
        end)
    end
    setupWrapper = function(self,id,...)
        if not active or not authorized() or not registry[id] then return originalSetup(self,id,...) end
        currentPage, currentId = "setup", id
        self:ClearTemplateRows()
        self.PublicPanel.HeaderText.TextLabel.Text = "Custom Server CC Panel"
        self:AddButton("Back","Back",function() currentPage,currentId=nil,nil; self:RenderMVPPreviewList() end)
        self:AddHeader(registry[id].Display or id)
        self:AddHeader("Cast: username or outfit ID (blank = default)")
        local cast, s = getCast(id), state(id)
        local main = self:AddTextInput("MVPMainActor","Main Actor",cast.MainUsername or "",function(value) cast.MainUsername=value end)
        main.PlaceholderText = "Username or outfit ID"
        local fields = {}
        for i=1,(id==GENIUS or id==YUKI) and 0 or 4 do
            local index = i
            fields[i] = self:AddTextInput("MVPGuest"..i,"Guest "..i,cast.TeammateUsernames[i] or "",function(value) cast.TeammateUsernames[index]=value end)
            fields[i].PlaceholderText = "Username or outfit ID"
        end
        local timeField, homeField, awayField
        local function finiteNumber(value, fallback, low, high, integer)
            local n = tonumber(value)
            if not n or n ~= n or n == math.huge or n == -math.huge then return fallback end
            n = math.clamp(n,low,high)
            return integer and math.floor(n+.5) or math.floor(n*100+.5)/100
        end
        local function save()
            cast.MainUsername = main.Text
            for i,field in ipairs(fields) do cast.TeammateUsernames[i]=field.Text end
            if timeField then s.seconds=finiteNumber(timeField.Text,s.seconds,0,120,false) end
            if homeField then s.home=finiteNumber(homeField.Text,s.home,0,20,true) end
            if awayField then s.away=finiteNumber(awayField.Text,s.away,0,20,true) end
        end
        self:AddHeader("Jerseys (preview only)")
        self:AddButton("N29MainJersey","Main Jersey: "..kitLabel(s.main),function() save(); openPicker(id,"main") end)
        if id~=GENIUS and id~=YUKI then
            self:AddButton("N29GuestJersey","Guest Default: "..kitLabel(s.guest),function() save(); openPicker(id,"guest") end)
            self:AddButton("N29IndividualGuestJerseys","Individual Guest Jerseys",function() save();guestMenu(id) end)
        end
        self:AddHeader("Eye VFX (experimental, preview only)")
        self:AddButton("N29EyeLab","Eye Lab: "..(getEyePreset(cast.MainUsername) and "Preset saved" or "Calibrate main actor"),function()
            if not active or not authorized() or lp.Team~=visitor or busy or lp:GetAttribute("MVPPreviewActive") then return end
            save()
            self:Close()
            runPreview(id,castSnapshot(cast),snapshot(s),true)
            if active and authorized() and lp.Team==visitor then
                if type(self.Open)=="function" then self:Open() end
                self:RenderMVPPreviewSetup(id)
            end
        end)
        if id==YUKI then
            self:AddButton("N29YukiEyeSide","Yukimiya glow: "..(s.yukiSide=="R" and "R marker" or "L marker"),function()
                save();s.yukiSide=s.yukiSide=="R" and "L" or "R";self:RenderMVPPreviewSetup(id)
            end)
            self:AddButton("N29YukiDebug","Eye target marker: "..(s.yukiDebug and "On" or "Off"),function()
                save();s.yukiDebug=not s.yukiDebug;self:RenderMVPPreviewSetup(id)
            end)
        end
        self:AddHeader("Scoreboard (preview only)")
        local timingLabels={native="Native timing",custom="Custom timing",hidden="Hidden"}
        self:AddButton("N29ScoreTimingMode","Scoreboard: "..timingLabels[s.timing],function()
            save()
            s.timing=({native="custom",custom="hidden",hidden="native"})[s.timing]
            self:RenderMVPPreviewSetup(id)
        end)
        if s.timing == "custom" then
            timeField=self:AddTextInput("N29ScoreSeconds","Appear at (seconds)",tostring(s.seconds),function(v) s.seconds=finiteNumber(v,s.seconds,0,120,false) end)
            timeField.PlaceholderText="e.g. 5.40"
            self:AddButton("N29ScoreEarlier","Earlier (-0.10s)",function() save();s.seconds=math.max(0,math.floor((s.seconds-.1)*100+.5)/100);self:RenderMVPPreviewSetup(id) end)
            self:AddButton("N29ScoreLater","Later (+0.10s)",function() save();s.seconds=math.min(120,math.floor((s.seconds+.1)*100+.5)/100);self:RenderMVPPreviewSetup(id) end)
        end
        self:AddButton("N29ScoreMode","Score: "..(s.scoreMode=="match" and "Match score (native)" or "Custom score (native UI)"),function()
            save();s.scoreMode=s.scoreMode=="match" and "custom" or "match"
            if s.scoreMode=="custom" and s.timing=="native" then s.timing="custom" end
            self:RenderMVPPreviewSetup(id)
        end)
        if s.scoreMode=="custom" then
            homeField=self:AddTextInput("N29HomeScore","Home score",tostring(s.home),function(v) s.home=finiteNumber(v,s.home,0,20,true) end)
            awayField=self:AddTextInput("N29AwayScore","Away score",tostring(s.away),function(v) s.away=finiteNumber(v,s.away,0,20,true) end)
            homeField.PlaceholderText="0-20";awayField.PlaceholderText="0-20"
        end
        self:AddButton("N29ScoreReset","Reset scoreboard settings",function()
            save();s.timing=id==GENIUS and "custom" or "native";s.seconds=id==GENIUS and 5.4 or 3;s.scoreMode="match";s.home=3;s.away=1
            self:RenderMVPPreviewSetup(id)
        end)
        self:AddButton("RunMVPPreview","Run Preview",function()
            if not active or not authorized() then return end
            if lp.Team ~= visitor or busy or lp:GetAttribute("MVPPreviewActive") then warn(PREFIX .. "Return to lobby and wait for current preview"); return end
            save()
            currentPage,currentId=nil,nil
            self:Close()
            packs:PreviewMVP(id,cast)
        end,true)
    end
    uninstall = function(force)
        if not force and (busy or lp:GetAttribute("MVPPreviewActive")) then return false end
        active=false
        if cancelEditor then pcall(cancelEditor) end
        if cancelEyeRender then pcall(cancelEyeRender) end
        if panel.RenderMVPPreviewSetup==setupWrapper then panel.RenderMVPPreviewSetup=originalSetup end
        if packs.PreviewMVP==previewWrapper then packs.PreviewMVP=originalPreview end
        if panel.__N29MVPJerseysUninstall==uninstall then panel.__N29MVPJerseysUninstall=nil end
        return true
    end
    panel.RenderMVPPreviewSetup = setupWrapper
    packs.PreviewMVP = previewWrapper
    panel.__N29MVPJerseysUninstall = uninstall
    log("Native MVP preview tools installed on demand ("..#presets.." kits)")
    return {stop=uninstall,busy=function() return busy end,setup=setupWrapper}
end

return installMVP
end
-- Extend native rows instead of replacing the CC panel or its server callbacks.
function ccTools.install()
    if not active or not authorized() or player:GetAttribute("CanUseCCPanel")~=true then
        ccTools.state="Official CC access unavailable";return
    end
    local ok,err=xpcall(function()
        local RS=game:GetService("ReplicatedStorage")
        local env=require(RS.Shared.environment)
        local function access()
            return player:GetAttribute("CanUseCCPanel")==true and
                (RunService:IsStudio() or (env.mode=="Custom" and workspace:GetAttribute("CustomServerOwnerId")==player.UserId))
        end
        if not access() then ccTools.state="Private owner only";return end
        local Knit=require(RS.Packages.Knit)
        local panel=Knit.GetController("CCPanel")
        local packs=Knit.GetController("Packs")
        assert(panel and packs and panel.Screen and panel.PublicPanel and panel.Templates and panel.ScrollingFrame,"Native CC panel not ready; load after game startup")
        assert(not panel.Screen:FindFirstChild("CCStudioRestore"),"Remove the older CCPanel Studio before installing BetterBLR")
        for _,name in ipairs({"IsPrivatePanel","RenderPrivatePanel","RenderPublicPanel","RenderSelectionPanel","RenderMVPPreviewList","RenderMVPPreviewSetup","ClearTemplateRows","AddTextInput","AddButton","AddHeader","AddToggle","AddDivider","Close","RenderMainPanel"}) do
            assert(type(panel[name])=="function","Missing native CC method: "..name)
        end
        assert(not table.isfrozen(panel),"Native CC controller is read-only")
        local screen,root,scroll=panel.Screen,panel.PublicPanel,panel.ScrollingFrame
        local header=root:FindFirstChild("HeaderText")
        assert(header and header:IsA("GuiObject"),"Native CC header unavailable")
        local originalPosition,originalHeaderActive=root.Position,header.Active
        local changedPosition=false
        local privatePosition=originalPosition
        local running=true
        local connections,dragConnections,patches={}, {}, {}
        local drag,searchConn,mvp,bottomSpacer
        local locked=false
        local function permitted()
            return running and active and authorized() and access() and panel:IsPrivatePanel()
        end
        local function patch(name,fn)
            local old=panel[name]
            assert(type(old)=="function","Missing CC method "..name)
            local wrapper=function(self,...)
                return fn(old,self,...)
            end
            patches[#patches+1]={name=name,old=old,wrapper=wrapper}
            panel[name]=wrapper
            return wrapper
        end
        local function stopSearch()
            if searchConn then searchConn:Disconnect();searchConn=nil end
        end
        local function stopDrag()
            drag=nil;disconnect(dragConnections)
        end
        -- Keep the native AutomaticCanvasSize and UIListLayout unchanged.
        -- A transparent trailing row makes any clipped tail harmless. The
        -- native ClearTemplateRows destroys its children; retain this one
        -- across page rebuilds without adding a layout/canvas update loop.
        local function attachBottomSpacer()
            local layout=panel.ListLayout
            if not running or not active or not access() or not layout or layout.Parent~=scroll
                or layout.FillDirection~=Enum.FillDirection.Vertical
                or scroll.AutomaticCanvasSize~=Enum.AutomaticSize.Y then return end
            if not bottomSpacer then
                bottomSpacer=Instance.new("Frame")
                bottomSpacer.Name="BetterBLRCCBottomSpacer"
                bottomSpacer.Size=UDim2.new(.967,0,0,48)
                bottomSpacer.LayoutOrder=1000000
                bottomSpacer.BackgroundTransparency=1
                bottomSpacer.BorderSizePixel=0
                bottomSpacer.Active=false
                bottomSpacer.Selectable=false
                bottomSpacer.Interactable=false
                bottomSpacer.Visible=true
            end
            if bottomSpacer.Parent~=scroll then bottomSpacer.Parent=scroll end
        end
        ccTools.stop=function(skipRender)
            if not running then return end
            running=false;stopSearch();stopDrag()
            if bottomSpacer then bottomSpacer:Destroy();bottomSpacer=nil end
            if mvp then pcall(mvp.stop,true);mvp=nil end
            for i=#patches,1,-1 do
                local p=patches[i]
                if panel[p.name]==p.wrapper then panel[p.name]=p.old end
            end
            disconnect(connections)
            if root.Parent and changedPosition then root.Position=originalPosition end
            if header.Parent then header.Active=originalHeaderActive end
            if not skipRender and screen.Parent and screen.Enabled and access() then
                pcall(function() panel:RenderMainPanel() end)
            end
            ccTools.state="Disabled"
        end
        local function labelOf(row)
            local t=row:FindFirstChild("TextLabel")
            return t and t:IsA("TextLabel") and t.Text or row.Name
        end
        -- Precompute visible row metadata once per native page. Filtering
        -- changes only visibility on text input; never rebuilds native callbacks.
        local function addSearch(self,prefix,categoryPicker)
            stopSearch()
            local children={}
            for _,row in ipairs(scroll:GetChildren()) do
                if row~=bottomSpacer and row:IsA("GuiObject") and row.Visible then children[#children+1]=row end
            end
            table.sort(children,function(a,b) return a.LayoutOrder<b.LayoutOrder end)
            local entries,headers,dividers,groups={}, {}, {}, {}
            local group
            for _,row in ipairs(children) do
                local name=row.Name
                if name:sub(1,7)=="Header_" then
                    group={name=labelOf(row),row=row}
                    groups[#groups+1]=group;headers[#headers+1]=group
                elseif name:sub(1,8)=="Divider_" then dividers[#dividers+1]=row
                elseif name~="Back" and (not prefix or name:sub(1,#prefix)==prefix) then
                    entries[#entries+1]={row=row,group=group,text=(labelOf(row).." "..name):lower()}
                end
            end
            if #entries==0 then return end
            local input=self:AddTextInput("BetterBLRCCSearch","Search","",function() end)
            if not input or not input:IsA("TextBox") then return end
            local searchRow=input.Parent
            if not searchRow or searchRow.Parent~=scroll then return end
            input.PlaceholderText=prefix=="MVP_" and "Search MVPs" or prefix=="Style_" and "Search styles" or prefix=="Flow_" and "Search flows" or "Search controls"
            local categoryIndex=0
            local categoryButton
            local function setVisible(row,v)
                if row.Parent==scroll and row.Visible~=v then row.Visible=v end
            end
            local function filter()
                if not permitted() or not screen.Enabled or not searchRow.Parent then return end
                local q=input.Text:lower():match("^%s*(.-)%s*$")
                local category=groups[categoryIndex]
                local found={}
                for _,entry in ipairs(entries) do
                    local show=(not category or entry.group==category) and
                        (q=="" or entry.text:find(q,1,true)~=nil or
                            (entry.group and entry.group.name:lower():find(q,1,true)~=nil))
                    show=show==true
                    setVisible(entry.row,show)
                    if show and entry.group then found[entry.group]=true end
                end
                for _,h in ipairs(headers) do setVisible(h.row,found[h]==true) end
                for _,row in ipairs(dividers) do setVisible(row,q=="" and categoryIndex==0) end
                scroll.CanvasPosition=Vector2.zero
            end
            if categoryPicker and #groups>0 then
                categoryButton=self:AddButton("BetterBLRCCCategory","Category: All",function()
                    if not permitted() then return end
                    categoryIndex=(categoryIndex+1)%(#groups+1)
                    local label=categoryButton and categoryButton:FindFirstChild("TextLabel")
                    if label then label.Text="Category: "..(groups[categoryIndex] and groups[categoryIndex].name or "All") end
                    filter()
                end)
            end
            -- Back remains first on selection pages; search and category follow.
            local insertOrder=prefix and 1 or 0
            local count=categoryButton and 2 or 1
            for _,row in ipairs(children) do
                if row.LayoutOrder>=insertOrder then row.LayoutOrder=row.LayoutOrder+count end
            end
            searchRow.LayoutOrder=insertOrder
            if categoryButton then categoryButton.LayoutOrder=insertOrder+1 end
            searchConn=input:GetPropertyChangedSignal("Text"):Connect(filter)
        end
        patch("ClearTemplateRows",function(old,self,...)
            stopSearch()
            if bottomSpacer then bottomSpacer.Parent=nil end
            local result=table.pack(old(self,...))
            attachBottomSpacer()
            return table.unpack(result,1,result.n)
        end)
        patch("Close",function(old,self,...)
            stopSearch();stopDrag()
            if header.Parent then header.Active=originalHeaderActive end
            return old(self,...)
        end)
        patch("RenderPublicPanel",function(old,self,...)
            stopDrag()
            if changedPosition and root.Parent then root.Position=originalPosition end
            if header.Parent then header.Active=originalHeaderActive end
            return old(self,...)
        end)
        patch("RenderPrivatePanel",function(old,self,...)
            local result=table.pack(old(self,...))
            if permitted() then
                header.Active=true
                if changedPosition then root.Position=privatePosition end
                self:AddDivider()
                self:AddHeader("Panel Layout")
                self:AddToggle("BetterBLRCCLock","Lock Panel Position",locked,function(on)
                    if not permitted() then return end
                    locked=on==true;stopDrag()
                    self:RenderPrivatePanel()
                end)
                self:AddButton("BetterBLRCCReset","Reset Panel Position",function()
                    if not permitted() then return end
                    stopDrag()
                    root.Position=originalPosition;privatePosition=originalPosition;changedPosition=false
                end)
                addSearch(self,nil,true)
            end
            return table.unpack(result,1,result.n)
        end)
        patch("RenderSelectionPanel",function(old,self,kind,...)
            local result=table.pack(old(self,kind,...))
            if permitted() and (kind=="Style" or kind=="Flow") then addSearch(self,kind.."_",false) end
            return table.unpack(result,1,result.n)
        end)
        patch("RenderMVPPreviewList",function(old,self,...)
            local result=table.pack(old(self,...))
            if permitted() then addSearch(self,"MVP_",false) end
            return table.unpack(result,1,result.n)
        end)
        local lazy
        lazy=patch("RenderMVPPreviewSetup",function(old,self,id,...)
            if not permitted() or player:GetAttribute("MVPPreviewActive") then return old(self,id,...) end
            -- Unwrap before the existing MVP installer captures native methods.
            if panel.RenderMVPPreviewSetup==lazy then panel.RenderMVPPreviewSetup=old end
            local worked,result=xpcall(function()
                local install=loadMVPImplementation()
                return install(panel,packs,permitted)
            end,debug.traceback)
            if worked then
                mvp=result;ccTools.state="Native CC + MVP preview ready"
            else
                ccTools.state="Native CC ready; enhanced MVP unavailable"
                warn("[BetterBLR CC] "..tostring(result))
            end
            -- Native method stays available even if the optional MVP module fails.
            return panel.RenderMVPPreviewSetup(self,id,...)
        end)
        local UIS=game:GetService("UserInputService")
        -- Only one header listener at rest. Global mouse input listeners exist
        -- exclusively during an actual drag, never during gameplay.
        connect(connections,header.InputBegan,function(input)
            if not permitted() or locked or not screen.Enabled or not root.Visible
                or input.UserInputType~=Enum.UserInputType.MouseButton1 then return end
            stopDrag()
            local cam=workspace.CurrentCamera
            local parentSize
            pcall(function() parentSize=root.Parent.AbsoluteSize end)
            if not parentSize or parentSize.X<1 or parentSize.Y<1 then parentSize=cam and cam.ViewportSize end
            if not parentSize or parentSize.X<1 or parentSize.Y<1 then return end
            drag={pointer=Vector2.new(input.Position.X,input.Position.Y),pos=root.Position,
                top=root.AbsolutePosition,size=root.AbsoluteSize,parentSize=parentSize}
            connect(dragConnections,UIS.InputChanged,function(i)
                if not drag then return end
                if not permitted() or locked or not screen.Enabled or not root.Visible then stopDrag();return end
                if i.UserInputType~=Enum.UserInputType.MouseMovement then return end
                local d=drag
                local delta=Vector2.new(i.Position.X,i.Position.Y)-d.pointer
                local x=math.clamp(d.top.X+delta.X,0,math.max(0,d.parentSize.X-d.size.X))-d.top.X
                local y=math.clamp(d.top.Y+delta.Y,0,math.max(0,d.parentSize.Y-d.size.Y))-d.top.Y
                root.Position=UDim2.new(d.pos.X.Scale+x/d.parentSize.X,d.pos.X.Offset,
                    d.pos.Y.Scale+y/d.parentSize.Y,d.pos.Y.Offset)
                privatePosition=root.Position;changedPosition=true
            end)
            connect(dragConnections,UIS.InputEnded,function(i)
                if i.UserInputType==Enum.UserInputType.MouseButton1 then stopDrag() end
            end)
            connect(dragConnections,UIS.WindowFocusReleased,stopDrag)
        end)
        connect(connections,screen:GetPropertyChangedSignal("Enabled"),function()
            if not screen.Enabled then stopSearch();stopDrag() end
        end)
        connect(connections,player:GetAttributeChangedSignal("CanUseCCPanel"),function()
            if not access() then ccTools.stop() end
        end)
        connect(connections,screen.Destroying,function() ccTools.stop(true) end)
        ccTools.state="Native CC ready; MVP loads on demand"
        if screen.Enabled and root.Visible then
            if permitted() then panel:RenderMainPanel() else attachBottomSpacer() end
        end
        log("Native CC navigation enabled. Open the official CC Panel (F4).")
    end,debug.traceback)
    if not ok then
        pcall(ccTools.stop)
        ccTools.state="CC tools unavailable"
        warn("[BetterBLR CC] "..tostring(err))
    end
end

end

local function cleanup(destroy)
    if not active then return end
    active=false;training.stop();pcall(ccTools.stop);stopHUD();stopPassAwareness();restoreChatTabs();stopReducedPostFX();cutsceneVFX.stop();jersey.stop();disconnect(all);restoreMenuModals();stopCursor();detach()
    if destroy and marker.Parent then marker:Destroy() end
    log("Removed; original settings, menu modals, cursor, chat tabs, post FX, cutscene VFX and jerseys restored")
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
    return label,paint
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

-- Existing Settings page, existing native action-row and toggle visuals.
-- The picker is built only when opened and destroyed on exit; no extra ScreenGui,
-- layout polling, persistent per-choice events or per-frame work.
local function jerseyMenu(s,toggleTemplate)
    local scroll,screen=s.scroll,s.screen
    local template
    for _,name in ipairs({"AwakeningOutfit","AnkleBreakerSound","GoalSound","StealSound","SaveSound"}) do
        local candidate=scroll:FindFirstChild(name)
        local action=candidate and candidate:FindFirstChild("Set",true)
        if candidate and candidate:IsA("GuiObject") and candidate.Archivable and action and action:IsA("GuiButton") and findTitle(candidate,action) then
            template=candidate;break
        end
    end
    local picker, pickerConns, savedVisible
    local captions, defaultPaint={}
    local function current() return active and authorized() and session==s end
    local function render()
        if defaultPaint then defaultPaint() end
        for side,label in pairs(captions) do
            label.Text=side.." Jersey: "..jersey.label(side)
        end
    end
    local function closePicker()
        if not picker then return end
        disconnect(pickerConns)
        local page=picker;picker=nil;pickerConns=nil
        if page.Parent then page:Destroy() end
        if scroll.Parent then scroll.Visible=savedVisible end
        savedVisible=nil
    end
    s.closePicker=closePicker

    if jersey.defaultAvailable then
        local _,paint=toggle(s,toggleTemplate,"DefaultJerseys","Default Jerseys (Blue / Red)",jersey.getDefault,function(on)
            jersey.setDefault(on);render()
        end)
        defaultPaint=paint
    end

    local function actionRow(parent,name,title,caption,callback,connections)
        if not template then return nil end
        local row=template:Clone()
        local action=row:FindFirstChild("Set",true)
        local label=action and findTitle(row,action)
        if not action or not action:IsA("GuiButton") or not label then row:Destroy();return nil end
        local buttonLabel=not action:IsA("TextButton") and action:FindFirstChildWhichIsA("TextLabel",true) or nil
        if not action:IsA("TextButton") and not buttonLabel then row:Destroy();return nil end
        for _,d in ipairs(row:GetDescendants()) do
            if d:IsA("LuaSourceContainer") then d:Destroy()
            elseif d:IsA("TextBox") then d.Visible=false;d.Text="";d.TextEditable=false
            elseif d:IsA("TextLabel") and d~=label and d~=buttonLabel then d.Text=""
            elseif d:IsA("GuiButton") and d~=action and not action:IsDescendantOf(d) then
                d.Active=false;d.Interactable=false
            end
        end
        label.AutoLocalize=false;label.Text=title;label.TextWrapped=false
        label.TextTruncate=Enum.TextTruncate.AtEnd
        if action:IsA("TextButton") then action.Text=caption;action.AutoLocalize=false
        else buttonLabel.Text=caption;buttonLabel.AutoLocalize=false end
        action.Active=true;action.Interactable=true
        row.Name=name;row.Visible=true
        if parent then row.Parent=parent end
        connect(connections,action.Activated,function()
            if current() then callback() end
        end)
        return row,label
    end

    local function openPicker(side)
        if not current() or not screen.Enabled or not scroll.Visible or not template then return end
        closePicker()
        local page=Instance.new("ScrollingFrame")
        page.Name="BetterBLRJerseyPicker"
        for _,prop in ipairs({"Size","Position","AnchorPoint","BackgroundColor3","BackgroundTransparency","BorderColor3","BorderSizePixel","ScrollBarThickness","ScrollBarImageColor3","ScrollBarImageTransparency","TopImage","MidImage","BottomImage","VerticalScrollBarPosition","VerticalScrollBarInset","ClipsDescendants","ZIndex"}) do
            page[prop]=scroll[prop]
        end
        for _,child in ipairs(scroll:GetChildren()) do
            if child:IsA("UIListLayout") or child:IsA("UIPadding") or child:IsA("UICorner") or child:IsA("UIStroke") or child:IsA("UIGradient") or child:IsA("UISizeConstraint") or child:IsA("UIAspectRatioConstraint") then
                child:Clone().Parent=page
            end
        end
        local layout=page:FindFirstChildOfClass("UIListLayout")
        if not layout then page:Destroy();return end
        page.ScrollingDirection=Enum.ScrollingDirection.Y
        page.AutomaticCanvasSize=Enum.AutomaticSize.Y
        page.CanvasSize=UDim2.fromOffset(0,0)
        page.CanvasPosition=Vector2.zero
        page.Visible=false
        page.Parent=scroll.Parent
        picker=page;pickerConns={};savedVisible=scroll.Visible
        local rowHeight=math.max(32,template.AbsoluteSize.Y)
        local ok,err=pcall(function()
            local function add(name,title,caption,callback,order)
                local row=assert(actionRow(page,name,title,caption,callback,pickerConns),"Native jersey option unavailable")
                row.LayoutOrder=order;row.Size=UDim2.new(1,0,0,rowHeight)
            end
            add("BetterBLRBack",side.." Jersey"..(jersey.getDefault() and " (saved choices)" or ""),"BACK",closePicker,0)
            local function choice(kit,i)
                local selected=jersey.get(side)==kit
                add("BetterBLRKit"..i,kit and kit.label or "Original (Server-selected)",selected and "SET" or "PICK",function()
                    jersey.set(side,kit)
                    render()
                    closePicker()
                end,i)
            end
            choice(nil,1)
            local choices=jersey.choices()
            for i,kit in ipairs(choices) do choice(kit,i+1) end
            add("BetterBLRRestore","Restore Both Jerseys","RESET",function()
                jersey.reset();render();closePicker()
            end,#choices+2)
        end)
        if not ok then closePicker();warn("[BetterBLR Jerseys] "..tostring(err));return end
        scroll.Visible=false;page.Visible=true
        connect(pickerConns,scroll:GetPropertyChangedSignal("Visible"),function()
            if picker==page and scroll.Visible then closePicker() end
        end)
    end
    if template then
        for _,side in ipairs({"Home","Away"}) do
            local row,label=actionRow(nil,"NativePreview"..side.."Jersey",side.." Jersey","PICK",function() openPicker(side) end,s.connections)
            if row then
                captions[side]=label
                table.insert(s.rows,row);s.ours[row]=true
            end
        end
    else
        warn("[BetterBLR Jerseys] Native picker row unavailable")
    end
    for i=#s.graphicsRows+1,#s.rows do table.insert(s.cosmeticRows,s.rows[i]) end
    render()
end

local function mountTraining(s,template)
    local ps=s.scroll:FindFirstChild("PSPlus")
    if not ps or not ps:IsA("GuiObject") or not training.prepare() then return end

    local COUNT=3
    local MAX=2147483647
    -- Reserve a contiguous block immediately after the chosen native row.
    -- Move only colliding *following* rows; never change earlier ordering or
    -- append to an unrelated settings category just because a gap is small.
    local function insertion(parent,anchor)
        local items={}
        for i,child in ipairs(parent:GetChildren()) do
            if child:IsA("GuiObject") then items[#items+1]={row=child,index=i} end
        end
        table.sort(items,function(a,b)
            local x,y=a.row.LayoutOrder,b.row.LayoutOrder
            if x==y then return a.index<b.index end
            return x<y
        end)
        local first,cap,changes=nil,nil,{}
        for _,item in ipairs(items) do
            local row=item.row
            if row==anchor then
                first=row.LayoutOrder+1;cap=first+COUNT-1
                if cap>MAX then return nil end
            elseif first then
                local desired=math.max(row.LayoutOrder,cap+1)
                if desired>MAX then return nil end
                if desired~=row.LayoutOrder then changes[#changes+1]={row,desired} end
                cap=desired
            end
        end
        if not first then return nil end
        return {first=first,changes=changes,items=items}
    end

    -- Keep the actual PSPlus instance and the original UIListLayout. For a
    -- fixed-height section, grow only when we can keep all old row heights
    -- and padding exactly the same. Otherwise use adjacent native outer rows.
    local list=ps:FindFirstChildOfClass("UIListLayout")
    local source=ps:FindFirstChild("ShowBalancing")
    local anchor=ps:FindFirstChild("ShowHitboxes") or source
    local parent,plan,growth=s.scroll,nil,nil
    if list and list.FillDirection==Enum.FillDirection.Vertical
        and list.SortOrder==Enum.SortOrder.LayoutOrder and canCopy(source) and anchor then
        local candidate=insertion(ps,anchor)
        local rowsStable,allFixed=true,true
        if candidate then
            for _,item in ipairs(candidate.items) do
                local row=item.row
                if row.AutomaticSize==Enum.AutomaticSize.Y or row.AutomaticSize==Enum.AutomaticSize.XY then
                    rowsStable=false
                end
                if row.Size.Y.Scale~=0 then allFixed=false end
            end
            local pad=list.Padding
            local nativePad=ps:FindFirstChildOfClass("UIPadding")
            local verticalPadScale=nativePad and
                (nativePad.PaddingTop.Scale~=0 or nativePad.PaddingBottom.Scale~=0)
            local verticalPadOffset=nativePad and
                (nativePad.PaddingTop.Offset~=0 or nativePad.PaddingBottom.Offset~=0)
            local auto=ps.AutomaticSize==Enum.AutomaticSize.Y or ps.AutomaticSize==Enum.AutomaticSize.XY
            local constraint=ps:FindFirstChildOfClass("UIAspectRatioConstraint") or ps:FindFirstChildOfClass("UISizeConstraint")
                or source:FindFirstChildOfClass("UIAspectRatioConstraint") or source:FindFirstChildOfClass("UISizeConstraint")
            if rowsStable and allFixed and pad.Scale==0 and not verticalPadScale and not constraint
                and source.Size.Y.Offset>0 then
                parent=ps;plan=candidate
                if not auto then growth={offset=COUNT*(source.Size.Y.Offset+pad.Offset)} end
            elseif rowsStable and not auto and not constraint and not verticalPadScale and not verticalPadOffset then
                -- For scale-only rows, or a fixed-offset section, the exact
                -- old/new height ratio is known without reading screen
                -- pixels. This also handles mixed UDim heights in a fixed
                -- offset section; leave all original offsets unchanged.
                local factor
                if source.Size.Y.Offset==0 and pad.Offset==0 and source.Size.Y.Scale>0 then
                    factor=1+COUNT*(source.Size.Y.Scale+pad.Scale)
                elseif ps.Size.Y.Scale==0 and ps.Size.Y.Offset>0 then
                    local h=ps.Size.Y.Offset
                    factor=1+COUNT*((source.Size.Y.Scale+pad.Scale)*h+source.Size.Y.Offset+pad.Offset)/h
                end
                if factor and factor>1 and factor<3 then parent=ps;plan=candidate;growth={factor=factor} end
            end
        end
    end
    if not plan then
        source=template;parent=s.scroll;plan=insertion(parent,ps)
        if not plan then training.status="Private+ layout has no free rows";return end
    end

    local edits={}
    s.restoreTrainingLayout=function()
        for i=#edits,1,-1 do
            local e=edits[i]
            if e.object.Parent and e.object[e.property]==e.applied then e.object[e.property]=e.original end
        end
        table.clear(edits)
        s.restoreTrainingLayout=nil
    end
    local function edit(object,property,new)
        edits[#edits+1]={object=object,property=property,original=object[property],applied=new}
        object[property]=new
    end
    if growth then
        local size=ps.Size
        if growth.offset then
            edit(ps,"Size",UDim2.new(size.X.Scale,size.X.Offset,size.Y.Scale,size.Y.Offset+growth.offset))
        else
            local factor=growth.factor
            for _,item in ipairs(plan.items) do
                local row=item.row;local rs=row.Size
                if rs.Y.Scale~=0 then
                    edit(row,"Size",UDim2.new(rs.X.Scale,rs.X.Offset,rs.Y.Scale/factor,rs.Y.Offset))
                end
            end
            local pad=list.Padding
            if pad.Scale~=0 then edit(list,"Padding",UDim.new(pad.Scale/factor,pad.Offset)) end
            edit(ps,"Size",UDim2.new(size.X.Scale,size.X.Offset,size.Y.Scale*factor,size.Y.Offset*factor))
        end
    end
    for _,change in ipairs(plan.changes) do edit(change[1],"LayoutOrder",change[2]) end
    local prefix=parent==ps and "" or "Training: "
    local function add(name,title,get,set,index)
        local before=#s.rows
        local _,paint=toggle(s,source,name,prefix..title,get,set)
        s.trainingPaint=s.trainingPaint or {}
        s.trainingPaint[#s.trainingPaint+1]=paint
        local row=s.rows[before+1]
        row.LayoutOrder=plan.first+index-1
        row.Parent=parent
    end
    add("TrainingLanding","Yellow Landing Indicator",function() return training.landing end,training.setLanding,1)
    add("TrainingMetavision","Blue Metavision Line",function() return training.metavision end,training.setMetavision,2)
    add("TrainingTrajectory","Ability Trajectory (L)",function() return training.trajectory end,training.setTrajectory,3)
    training.status=parent==ps and "Private+ training mounted" or "Private+ training adjacent (fixed/unknown layout)"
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
               rows={},ours={},orders={},connections={},graphicsRows={},cosmeticRows={},docked=false}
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
    s.graphicsRows=table.clone(s.rows)
    if jersey.available then jerseyMenu(s,template) end
    local ok,reason = arrange(s)
    if not ok then detach() report(reason) return end
    local beforeTraining=#s.rows
    local trainingOK,trainingError=pcall(mountTraining,s,template)
    if not trainingOK then
        training.stop()
        for i=#s.rows,beforeTraining+1,-1 do
            local row=table.remove(s.rows,i);s.ours[row]=nil;row:Destroy()
        end
        if s.restoreTrainingLayout then s.restoreTrainingLayout() end
        s.trainingPaint=nil
        warn("[BetterBLR Training] "..tostring(trainingError))
    end
    -- One event for actual opens/closes, not a recurring update.
    connect(s.connections,screen:GetPropertyChangedSignal("Enabled"),function()
        if not active or session ~= s then return end
        if not screen.Enabled and s.closePicker then s.closePicker() end
        if screen.Enabled and s.trainingPaint then
            for _,paint in ipairs(s.trainingPaint) do paint() end
        end
        if not s.docked then return end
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
    return {version="0.2.27",ccPanel=ccTools.state,training={landing=training.landing,metavision=training.metavision,trajectory=training.trajectory,slot=training.slot,status=training.status},jerseys=jersey.status(),fps=lastFPS,ping=lastPing,hudOn=hudOn,memoryMB=ok and mem or nil,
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
ccTools.install()
startHUD()
local topbarOK,topbarError=pcall(installTopbarFix)
if not topbarOK then warn("[BetterBLR] Topbar fix: "..tostring(topbarError)) end
log("v0.2.27 loaded. Cutscene VFX Reduction: 0% (normal); jerseys original; native CC tools when authorized.")
