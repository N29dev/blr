-- Original ModuleScript: per-MVP, session-local options for the official CC panel.
-- Does not grant CC access, load avatars, run cutscenes, or change match score.
local Options = {}
local modes = {native = true, custom = true, hidden = true}

local function boundedNumber(value, fallback, largest, integer)
    local n = tonumber(value)
    if not n or n ~= n or n == math.huge or n == -math.huge then return fallback end
    n = math.max(0, math.min(n, largest))
    return integer and math.floor(n + .5) or n
end

-- Strings preserve numeric outfit IDs; accept only named inputs or numeric IDs.
function Options.Actor(kind, text)
    if type(text) ~= "string" then return nil end
    text = text:match("^%s*(.-)%s*$")
    if text == "" then return nil end
    if kind == "outfit" and #text <= 20 and text:match("^[1-9]%d*$") then
        return {Kind = "OutfitId", Value = text}
    end
    if kind == "username" and #text <= 20 and text:match("^[%w_]+$") then
        return {Kind = "Username", Value = text}
    end
    return nil
end

-- Caller supplies actual kit metadata via official registry lookup.
function Options.Jersey(side, index, lookup)
    if side ~= "Home" and side ~= "Away" then return nil end
    local n = tonumber(index)
    if not n or n ~= n or n < 1 or n >= math.huge or n % 1 ~= 0 then return nil end
    if not lookup(side, n) then return nil end
    return {Side = side, Index = n}
end

function Options.Scoreboard(mode, time, scoreMode, home, away)
    return {
        Timing = modes[mode] and mode or "native",
        Seconds = boundedNumber(time, 0, 120, false),
        ScoreMode = scoreMode == "custom" and "custom" or "match",
        Home = boundedNumber(home, 0, 999, true),
        Away = boundedNumber(away, 0, 999, true),
    }
end

-- Native mode stays tied to the existing cutscene cue, not a second timer.
function Options.OnNativeScoreboardCue(options, show)
    if options.Timing == "native" then show(options) end
end

-- Custom mode drives only a dedicated preview overlay. Never change match score.
function Options.ScheduleCustomScoreboard(options, show)
    if options.Timing ~= "custom" then return function() end end
    local pending, cancelled
    pending = task.delay(options.Seconds, function()
        pending = nil
        if not cancelled then show(options) end
    end)
    return function()
        cancelled = true
        if pending then task.cancel(pending); pending = nil end
    end
end

function Options.NewStore()
    local byMVP = {}
    return {
        Get = function(id)
            if not byMVP[id] then
                byMVP[id] = {Actors = {}, Jerseys = {}, Scoreboard = Options.Scoreboard("native")}
            end
            return byMVP[id]
        end,
        Clear = function(id) byMVP[id] = nil end,
    }
end

return Options
