-- BetterBLR native proposal: resolve LOCAL team appearance from official data.
-- Do not change authoritative team, TeamColor, match state, or inventory.
-- The existing character and scoreboard renderers call this on updates.
local Presentation = {}

local DEFAULT = {
    Home = {Side = "Home", Index = 1},
    Away = {Side = "Away", Index = 2},
}
local function validSide(side)
    return side == "Home" or side == "Away"
end

local function lookup(registry, side, index)
    if type(registry) ~= "table" or not validSide(side) then return nil end
    local list = registry[side]
    if type(list) ~= "table" then return nil end
    local numeric = tonumber(index)
    if not numeric or numeric < 1 or numeric >= math.huge or numeric % 1 ~= 0 then return nil end
    return list[numeric] or list[tostring(numeric)]
end

local function resolveChoice(kits, choice)
    if type(choice) ~= "table" then return nil end
    local kit = lookup(kits, choice.Side, choice.Index)
    if type(kit) ~= "table" or type(kit.Shirt) ~= "string"
        or type(kit.Pants) ~= "string" then return nil end
    return kit
end

-- matchIndex: game-authoritative kit index for the actual team.
-- preferences: {DefaultJerseys = false, Home = {Side="Home", Index=1},
--               Away = nil}; nil choice means Original/server selected.
-- kits / colors: official TeamJerseys and TeamColors tables, passed by caller.
function Presentation.Resolve(actualSide, matchIndex, preferences, kits, colors)
    if not validSide(actualSide) then return nil end
    local source = {Side = actualSide, Index = matchIndex}
    local prefs = type(preferences) == "table" and preferences or {}
    local requested = prefs.DefaultJerseys == true and DEFAULT[actualSide] or prefs[actualSide]
    if resolveChoice(kits, requested) then source = requested end
    local kit = resolveChoice(kits, source)
    if not kit then return nil end -- native renderer handles missing metadata

    local color = lookup(colors, source.Side, source.Index)
    local gradients = type(colors) == "table" and colors.Gradients or nil
    local gradient = lookup(gradients, source.Side, source.Index)
    return {
        ActualSide = actualSide, -- identity used for scoring/eligibility
        SourceSide = source.Side,
        Index = tonumber(source.Index),
        Shirt = kit.Shirt,
        Pants = kit.Pants,
        Logo = kit.Logo,
        Color = typeof(color) == "Color3" and color or nil,
        Gradient = typeof(gradient) == "ColorSequence" and gradient or nil,
    }
end

-- Existing character renderer owns clothing lifecycle. Use after its normal
-- clothing setup, for humans and the AI goalkeeper, on the local client only.
-- Do not create duplicates or alter accessories/awakening outfits.
function Presentation.ApplyClothing(character, style)
    if not character or not style then return false end
    local shirt = character:FindFirstChildOfClass("Shirt")
    local pants = character:FindFirstChildOfClass("Pants")
    if shirt and shirt.ShirtTemplate ~= style.Shirt then shirt.ShirtTemplate = style.Shirt end
    if pants and pants.PantsTemplate ~= style.Pants then pants.PantsTemplate = style.Pants end
    return shirt ~= nil and pants ~= nil
end

return Presentation
