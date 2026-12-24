local player=game:GetService("Players").LocalPlayer
local gui=Instance.new("ScreenGui")
gui.Name="MountainHUD"
gui.ResetOnSpawn=false
gui.Parent=player:WaitForChild("PlayerGui")
local label=Instance.new("TextLabel")
label.Size=UDim2.fromOffset(250,70)
label.Position=UDim2.fromOffset(12,12)
label.BackgroundTransparency=0.25
label.TextScaled=true
label.Parent=gui
local function refresh()
 label.Text=string.format("Ore: %d | Banked: %d",player:GetAttribute("Ore") or 0,player:GetAttribute("BankedOre") or 0)
end
for _,key in {"Ore","BankedOre"} do player:GetAttributeChangedSignal(key):Connect(refresh) end
refresh()
