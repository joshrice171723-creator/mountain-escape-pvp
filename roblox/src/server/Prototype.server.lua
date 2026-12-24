local Players = game:GetService("Players")
local world = Instance.new("Folder")
world.Name = "MountainPrototype"
world.Parent = workspace
local function block(name, size, pos, color)
 local p = Instance.new("Part")
 p.Name = name
 p.Anchored = true
 p.Size = size
 p.Position = pos
 p.Color = color
 p.Parent = world
 return p
end
block("Valley", Vector3.new(180,4,180), Vector3.new(0,-2,0), Color3.fromRGB(75,110,68))
for i=1,8 do
 block("MountainStep"..i, Vector3.new(24,4,12), Vector3.new(0,i*3,-i*10), Color3.fromRGB(105,105,100))
end
local spawn = Instance.new("SpawnLocation")
spawn.Anchored = true
spawn.Size = Vector3.new(8,1,8)
spawn.Position = Vector3.new(0,1,15)
spawn.Parent = world
local ore = block("Ore", Vector3.new(4,4,4), Vector3.new(12,2,0), Color3.fromRGB(115,120,135))
local prompt = Instance.new("ProximityPrompt")
prompt.ActionText = "Gather"
prompt.MaxActivationDistance = 8
prompt.HoldDuration = 1
prompt.Parent = ore
local cooldown = {}
local function near(player, part)
 local char = player.Character
 local root = char and char:FindFirstChild("HumanoidRootPart")
 local hum = char and char:FindFirstChildOfClass("Humanoid")
 return root and hum and hum.Health > 0 and (root.Position-part.Position).Magnitude <= 10
end
local function init(player)
 player:SetAttribute("Agility",1)
 player:SetAttribute("Ore",0)
 player:SetAttribute("BankedOre",0)
end
Players.PlayerAdded:Connect(init)
for _,p in Players:GetPlayers() do init(p) end
Players.PlayerRemoving:Connect(function(p) cooldown[p]=nil end)
prompt.Triggered:Connect(function(p)
 if not near(p,ore) or (cooldown[p] or 0)>os.clock() then return end
 cooldown[p]=os.clock()+2
 p:SetAttribute("Ore",math.min(35,(p:GetAttribute("Ore") or 0)+1))
end)
local exit = block("Escape",Vector3.new(12,1,8),Vector3.new(0,27,-80),Color3.fromRGB(70,180,130))
local escape = Instance.new("ProximityPrompt")
escape.ActionText="Bank haul"
escape.MaxActivationDistance=8
escape.Parent=exit
escape.Triggered:Connect(function(p)
 if not near(p,exit) then return end
 local amount=p:GetAttribute("Ore") or 0
 p:SetAttribute("Ore",0)
 p:SetAttribute("BankedOre",(p:GetAttribute("BankedOre") or 0)+amount)
end)
