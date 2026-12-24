local Rules = {}
Rules.TickSeconds = 0.6
function Rules.fallChance(unlock, mastered, initial, level)
 return math.floor(initial * math.max(0, mastered - math.max(unlock, level)) / (mastered - unlock) + 0.5)
end
return Rules
