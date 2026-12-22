{
  "trials": [
    {"mode":"local","style":"balanced","seed":1974,"minutes":8,"policy":"ammo"},
    {"mode":"near","style":"balanced","seed":1974,"minutes":8,"policy":"ammo"},
    {"mode":"local","style":"range","seed":5821,"minutes":8,"policy":"ammo"},
    {"mode":"near","style":"range","seed":5821,"minutes":8,"policy":"ammo"},
    {"mode":"near","style":"range","seed":5821,"minutes":8,"policy":"food"},
    {"mode":"local","style":"mage","seed":8463,"minutes":8,"policy":"ammo"},
    {"mode":"near","style":"mage","seed":8463,"minutes":8,"policy":"ammo"},
    {"mode":"near","style":"switch","seed":1974,"minutes":8,"policy":"ammo"},
    {"mode":"solo","style":"balanced","seed":1974,"minutes":6,"policy":"ammo"},
    {"mode":"realm","style":"balanced","seed":1974,"minutes":6,"policy":"ammo"}
  ],
  "modules":["online","skills","pvp","visual","entry"],
  "checks":[
    "Record starter gear, time to first kill and upgrade, kills, deaths, remaining supplies and stop reason.",
    "Compare matched local and near runs for rival pressure, early deaths and lost progression.",
    "Compare ranged purchase policies for ammunition starvation, food shortages and survival.",
    "Verify damage-based style and HP XP, shared melee allocation and accelerated progression.",
    "Verify session invitations, trade, save persistence, inventory isolation and absolute Solo exclusion from hosted worlds.",
    "Exercise starter gathering, crafting, recipe requirements and insufficient-resource handling in Solo and Realm.",
    "Verify PvP style changes, prayers, food cooldown and feedback; inspect desktop and mobile screenshots for playable combat, banking and skills.",
    "Verify combat-20 dungeon gating, one-to-five entrant limits and Blackpine outcomes with food without assuming solo scaling."
  ],
  "followup":"Return per-trial metrics, event timelines, module assertions and screenshots for adjudication. Prioritize identity leakage, inventory or trade corruption, blocked starter progression and repeatable supply or death spirals. Distinguish intended difficulty and accelerated XP from defects. Recommend targeted reruns only where evidence is ambiguous; make no changes."
}