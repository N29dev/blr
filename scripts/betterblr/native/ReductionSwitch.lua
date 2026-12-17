-- BetterBLR native proposal: bind EXISTING Settings GUI objects.
-- One 3-position control: red/off -> yellow/half -> green/max -> red.
-- The native settings controller remains responsible for persistence.
local Switch = {}
local COLORS = {
    [0] = Color3.fromRGB(208, 67, 67),
    [50] = Color3.fromRGB(225, 186, 62),
    [100] = Color3.fromRGB(104, 208, 99),
}
local POSITIONS = {[0] = 0.17, [50] = 0.5, [100] = 0.83}

function Switch.Bind(label, track, knob, initialValue, onChanged)
    assert(COLORS[initialValue], "Invalid reduction")
    assert(type(onChanged) == "function", "Settings callback required")
    local value = initialValue
    knob.Size = UDim2.new(0.28, 0, knob.Size.Y.Scale, knob.Size.Y.Offset)
    knob.AnchorPoint = Vector2.new(0.5, knob.AnchorPoint.Y)
    local function paint()
        label.Text = "Cutscene FX Reduction: " .. value .. "%"
        knob.Position = UDim2.new(POSITIONS[value], 0, 0.5, 0)
        knob.BackgroundColor3 = COLORS[value]
        track.BackgroundColor3 = COLORS[value]
    end
    local function set(nextValue, notify)
        if not COLORS[nextValue] then return false end
        if nextValue == value then return true end
        if notify and onChanged(nextValue) == false then return false end
        value = nextValue
        paint()
        return true
    end
    local connection = knob.Activated:Connect(function()
        set(value == 100 and 0 or value + 50, true)
    end)
    paint()
    return {
        Set = function(nextValue) return set(nextValue, false) end,
        Get = function() return value end,
        Destroy = function() connection:Disconnect() end,
    }
end

return Switch
