-- Original client ModuleScript: presentation policy and path renderer.
-- Reuse native prediction/shot math. No remotes, physics changes or ability calls.
local Views = {}

-- Existing live GK/passive rules take precedence. Supply the server-authorized
-- Private+ training flag, not a client preference or spoofed goalie state.
function Views.ShouldRender(nativeEligible, trainingAuthorized, preference)
    return nativeEligible == true or (trainingAuthorized == true and preference == true)
end

-- Path renderer for the output of an existing pure trajectory solver.
-- Call only while authorized/training enabled; use the existing aim lifecycle.
function Views.NewPath(parent, adornee, color)
    local path
    local disposed = false
    local function clear()
        if path then path:Destroy(); path = nil end
    end
    local function render(points, allowed)
        if disposed then return false end
        if allowed ~= true or type(points) ~= "table" or #points < 2 or #points > 181 then
            clear()
            return false
        end
        for _, point in ipairs(points) do
            if typeof(point) ~= "Vector3" then clear(); return false end
            local function finite(n) return n == n and math.abs(n) < 1e7 end
            if not (finite(point.X) and finite(point.Y) and finite(point.Z)) then clear(); return false end
        end
        if not path then
            path = Instance.new("WireframeHandleAdornment")
            path.Name = "PrivateTrainingTrajectory"
            path.Adornee = adornee
            path.Color3 = color
            path.Thickness = 2
            path.Parent = parent
        end
        path:Clear()
        path:AddPath(points, false)
        return true
    end
    return {
        Render = render,
        Clear = clear,
        Destroy = function() disposed = true; clear() end,
    }
end

-- Register only pure preview solvers for supported moves. Solvers return
-- world-space trajectory points; unsupported moves return nil (never fire a move).
function Views.NewRegistry()
    local solvers = {}
    return {
        Register = function(style, slot, solve)
            assert(type(style) == "string" and type(slot) == "string" and type(solve) == "function")
            solvers[style] = solvers[style] or {}
            solvers[style][slot] = solve
        end,
        Resolve = function(style, slot, context)
            local solve = solvers[style] and solvers[style][slot]
            if not solve then return nil end
            local ok, points = pcall(solve, context)
            if ok then return points end
            return nil
        end,
    }
end

return Views
