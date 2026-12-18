-- Native client ModuleScript (developer integration proposal).
-- Usage in the Settings/HUD controller:
-- local hud = PerformanceStats.Bind(existingTextLabel)
-- hud.SetEnabled(settings.PerformanceStats)
-- hud.Destroy()  -- when the owning UI/controller is removed
local Players = game:GetService("Players")
local Stats = game:GetService("Stats")

local PerformanceStats = {}

function PerformanceStats.Bind(label)
    local player = Players.LocalPlayer
    local enabled, destroyed = false, false
    local pending

    local function stop()
        if pending then task.cancel(pending); pending = nil end
    end

    local function update()
        if not enabled or destroyed then return end

        local fpsOK, frameTime = pcall(function() return Stats.FrameTime end)
        local pingOK, ping = pcall(function() return player:GetNetworkPing() end)
        local fpsText = fpsOK and type(frameTime) == "number" and frameTime > 0
            and frameTime < math.huge and string.format("%.0f FPS", 1 / frameTime) or "-- FPS"
        local pingText = pingOK and type(ping) == "number" and ping >= 0
            and ping < math.huge and string.format("%.0f ms (one-way)", ping * 1000) or "-- ms"
        local region = workspace:GetAttribute("ServerRegion")

        local text = fpsText .. " | " .. pingText
        if type(region) == "string" and region ~= "" then text = text .. " | " .. region end
        if label.Text ~= text then label.Text = text end

        -- One scheduled refresh while ON. No frame-event connections.
        pending = task.delay(1, function()
            pending = nil
            update()
        end)
    end

    local function setEnabled(on)
        if destroyed then return end
        on = on == true
        if enabled == on then return end
        enabled = on
        stop()
        label.Visible = enabled
        if enabled then update() end
    end

    label.Visible = false
    return {
        SetEnabled = setEnabled,
        Destroy = function()
            enabled, destroyed = false, true
            stop()
            if label.Parent then label.Visible = false end
        end,
    }
end

return PerformanceStats
