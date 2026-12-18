-- Native client ModuleScript (developer integration proposal).
-- Usage: TeamChat.EnableTabs(true)
-- Optional: call TeamChat.AddPosition from the existing OnChatWindowAdded
-- callback, composing with the existing prefix. Do not replace other callbacks.
local Players = game:GetService("Players")
local TextChatService = game:GetService("TextChatService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local TeamChat = {}
local roles = {GK=true, CF=true, CFL=true, CFR=true, CM=true, LW=true, RW=true, LM=true, RM=true}

function TeamChat.EnableTabs(enabled)
    local tabs = TextChatService:FindFirstChildOfClass("ChannelTabsConfiguration")
    if tabs then tabs.Enabled = enabled == true end
end

local function positionOf(sender)
    local teams = ReplicatedStorage:FindFirstChild("Teams")
    local team = sender.Team
    local roster = teams and team and
        (teams:FindFirstChild(team.Name) or teams:FindFirstChild(team.Name .. "Team"))
    if not roster then return nil end

    for _, slot in ipairs(roster:GetChildren()) do
        if slot:IsA("ObjectValue") and roles[slot.Name]
            and (slot.Value == sender or (sender.Character and slot.Value == sender.Character)) then
            return slot.Name
        end
    end
end

-- Call after existing chat decoration. Pass the existing properties if present.
-- No channel creation, extra remotes, polling or changes to text filtering.
function TeamChat.AddPosition(message, properties)
    local player = Players.LocalPlayer
    local source, channel = message.TextSource, message.TextChannel
    local team = player and player.Team
    if not team or player.Neutral or not source or not channel
        or (team.Name ~= "Home" and team.Name ~= "Away")
        or channel.Name ~= "RBXTeam" .. team.TeamColor.Name then
        return properties
    end

    local sender = Players:GetPlayerByUserId(source.UserId)
    if not sender or sender.Neutral or sender.Team ~= team then return properties end
    local role = positionOf(sender)
    if not role then return properties end

    local window = TextChatService:FindFirstChildOfClass("ChatWindowConfiguration")
    if not window then return properties end
    local prefix = properties and properties.PrefixText
    if not prefix or prefix == "" then prefix = message.PrefixText or "" end
    properties = properties or window:DeriveNewMessageProperties()
    properties.PrefixText = "[" .. role .. "] " .. prefix
    return properties
end

return TeamChat
