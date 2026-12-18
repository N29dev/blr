-- Original client ModuleScript. Attach to the *accepted* native pass request,
-- never to another key binding or a replicated request/remote of its own.
local PassAwareness = {}

function PassAwareness.New(parent, canShow)
    assert(type(canShow) == "function", "Supply current eligibility")
    local alive, current = true, nil

    local function clear()
        local pulse = current
        current = nil
        if not pulse then return end
        if pulse.timer then task.cancel(pulse.timer) end
        for _, conn in ipairs(pulse.connections) do conn:Disconnect() end
        pulse.folder:Destroy()
    end

    local function show(friendlyModels, invalidationSignals)
        clear()
        if not alive or not canShow() then return false end
        local folder = Instance.new("Folder")
        folder.Name = "PassAwarenessLocal"
        local seen = {}
        local count = 0
        -- Caller supplies only currently visible/eligible friendly roster models,
        -- including friendly AI goalkeeper if applicable; never enemy targets.
        for _, model in ipairs(friendlyModels) do
            if model and model:IsA("Model") and model.Parent and not seen[model] then
                seen[model] = true
                local humanoid = model:FindFirstChildOfClass("Humanoid")
                if humanoid and humanoid.Health > 0 then
                    local highlight = Instance.new("Highlight")
                    highlight.Adornee = model
                    highlight.DepthMode = Enum.HighlightDepthMode.Occluded
                    highlight.FillColor = Color3.fromRGB(24, 112, 255)
                    highlight.OutlineColor = Color3.fromRGB(135, 210, 255)
                    highlight.FillTransparency = .35
                    highlight.OutlineTransparency = .15
                    highlight.Parent = folder
                    count = count + 1
                end
            end
        end
        if count == 0 then folder:Destroy(); return false end
        folder.Parent = parent
        local pulse = {folder = folder, connections = {}}
        current = pulse
        -- Signals should fire on possession loss, team/roster change,
        -- settings disable, respawn or match end. Stop immediately on any.
        for _, signal in ipairs(invalidationSignals or {}) do
            pulse.connections[#pulse.connections + 1] = signal:Connect(function()
                if current == pulse then clear() end
            end)
        end
        pulse.timer = task.delay(1.5, function()
            pulse.timer = nil
            if current == pulse then clear() end
        end)
        return true
    end
    return {
        Show = show,
        Clear = clear,
        Destroy = function() alive = false; clear() end,
    }
end

return PassAwareness
