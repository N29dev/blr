-- Original client ModuleScript. Use from the existing lighting/UI controllers.
-- No polling, camera/input writes, cloned cursor or external settings path.
local TweenService = game:GetService("TweenService")
local QoL = {}

-- nativeEnabled MUST be the lighting configuration's unmodified value.
function QoL.ApplyPostFX(effect, nativeEnabled, reduce)
    if not effect or type(nativeEnabled) ~= "boolean" then return false end
    if effect:IsA("BloomEffect") or effect:IsA("SunRaysEffect") then
        effect.Enabled = nativeEnabled and not (reduce == true)
        return true
    end
    return false -- leave every other effect to the native renderer
end

-- Assign the existing cursor a dedicated ScreenGui in Studio. All menu layers
-- must have a smaller explicit DisplayOrder; keep the cursor non-interactive.
function QoL.SetCursorLayer(cursorGui, displayOrder)
    assert(cursorGui:IsA("ScreenGui"), "Cursor ScreenGui required")
    cursorGui.DisplayOrder = displayOrder
    cursorGui.ZIndexBehavior = Enum.ZIndexBehavior.Global
end

-- Call at every OPEN/CLOSE of a full-screen modal. The caller owns menu
-- visibility, camera restoration and nested-menu stack handling.
function QoL.SetMenuModal(button, isOpen)
    assert(button:IsA("GuiButton"), "Use the existing visible close button")
    button.Modal = isOpen == true
end

-- Call from existing Settings Open/Close lifecycle. Use an explicitly
-- designed center/dock UDim2 for the current viewport; no resize loop.
function QoL.BindDock(frame)
    local tween
    local disposed = false
    local function cancel()
        if tween then tween:Cancel(); tween:Destroy(); tween = nil end
    end
    local function place(position, animate)
        if disposed then return end
        cancel()
        if animate then
            tween = TweenService:Create(frame, TweenInfo.new(.18, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {Position = position})
            tween:Play()
        else
            frame.Position = position
        end
    end
    return {
        Place = place,
        Cancel = cancel,
        Destroy = function() disposed = true; cancel() end,
    }
end

return QoL
