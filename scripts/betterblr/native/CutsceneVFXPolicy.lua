-- BetterBLR native proposal: client ModuleScript.
-- Use on an owned cutscene clone BEFORE playback. Never edit shared assets.
-- Create one context per playback, including for sources streamed later.
-- A context deliberately snapshots the preference so a running scene is stable.
local Policy = {}
local Context = {}
Context.__index = Context

local ZERO_SPIN = Vector3.new(0, 0, 0)
local INVISIBLE = NumberSequence.new(1)
local ZERO_WIDTH = NumberSequence.new(0)
local BEAM_WIDTHS = {
    "Width0", "Width1", "StartWidth0", "StartWidth1",
    "Width0_Start", "Width0_End", "Width1_Start", "Width1_End",
}

local function valid(reduction)
    return reduction == 0 or reduction == 50 or reduction == 100
end

function Policy.New(reduction)
    assert(valid(reduction), "Reduction must be 0, 50 or 100")
    return setmetatable({
        Reduction = reduction,
        -- Weak keys: no ownership of short-lived cutscene clones.
        Prepared = setmetatable({}, {__mode = "k"}),
    }, Context)
end

function Context:Count(original)
    if self.Reduction == 100 then return 0 end
    local count = original == nil and 1 or original
    if self.Reduction == 50 and type(count) == "number" and count >= 2 and count < math.huge then
        return math.max(1, math.floor(count * 0.5 + 0.5))
    end
    return count
end

local function scaleCount(ctx, obj)
    local original = obj:GetAttribute("EmitCount")
    local count = ctx:Count(original)
    -- Do not add an implicit default of one in balanced mode.
    if ctx.Reduction == 100 or original ~= nil then
        if original ~= count then obj:SetAttribute("EmitCount", count) end
    end
end

local function meshEmitter(obj)
    local a, b = obj:FindFirstChild("Start"), obj:FindFirstChild("End")
    return a and b and a:IsA("BasePart") and b:IsA("BasePart")
end

local function screenEmitter(obj)
    if obj:GetAttribute("Enabled") ~= true then return false end
    for _, child in ipairs(obj:GetChildren()) do
        if child:IsA("Attachment") and child:HasTag("Shockwave") then return false end
    end
    return true
end

local function existingAttribute(obj, key, value)
    if obj:GetAttribute(key) ~= nil then obj:SetAttribute(key, value) end
end

-- Use for late, newly cloned visual effects too. Do not call on gameplay VFX
-- or an active clone already being animated. The context prevents double scaling.
function Context:PrepareObject(obj)
    local reduction = self.Reduction
    if reduction == 0 or self.Prepared[obj] then return end
    self.Prepared[obj] = true
    local class = obj.ClassName
    if class == "ParticleEmitter" then
        scaleCount(self, obj)
        obj.Rate = obj.Rate * (100 - reduction) / 100
    elseif class == "Model" and meshEmitter(obj) then
        scaleCount(self, obj)
        if reduction == 100 then existingAttribute(obj, "Enabled", false) end
    elseif reduction == 100 then
        if class == "Beam" then
            obj.Enabled = false
            obj.Transparency = INVISIBLE
            obj.Width0, obj.Width1 = 0, 0
            -- Prevent native emission from restoring widths on its clones.
            for _, key in ipairs(BEAM_WIDTHS) do obj:SetAttribute(key, 0) end
            obj:SetAttribute("Transparency_Scale_Start", 1)
            obj:SetAttribute("Transparency_Scale_End", 1)
        elseif class == "Trail" then
            obj.Enabled = false
            obj.Transparency = INVISIBLE
            obj.WidthScale = ZERO_WIDTH
        elseif class == "Model" then
            existingAttribute(obj, "SpinRotation", ZERO_SPIN)
            existingAttribute(obj, "Scale_Start", 1)
            existingAttribute(obj, "Scale_End", 1)
        elseif obj:IsA("BasePart") and screenEmitter(obj) then
            obj:SetAttribute("Enabled", false)
            obj.Transparency = 1
        end
    end
end

-- Call exactly once for the complete clone, before starting animation.
-- root is an owned cutscene visual hierarchy, not ReplicatedStorage or Workspace.
function Context:PrepareClone(root)
    if self.Reduction == 0 then return root end
    self:PrepareObject(root)
    for _, obj in ipairs(root:GetDescendants()) do self:PrepareObject(obj) end
    return root
end

-- OPTIONAL native emitter fast path. Pass a trusted, VISUAL-ONLY dispatch kind.
-- Skip a leaf only while preserving the emitter's normal completion contract.
-- Never use this to skip a whole timeline, gameplay effect or parent traversal.
function Context:SkipVisualLeaf(kind)
    if self.Reduction ~= 100 then return false end
    return kind == "ParticleEmitter" or kind == "MeshEmitter"
        or kind == "Beam" or kind == "Trail" or kind == "ScreenEffect"
        or kind == "SpinEffect"
end

return Policy
