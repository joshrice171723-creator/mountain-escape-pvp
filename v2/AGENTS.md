# Mountain Escape PvP V2 · Wilderness planning

Use one game source and one build for both modes. Run node build.mjs once.
Riftmarch.html uses the realm. Solo.html uses browser storage and separate Normal and Dev slots.
For an owner-requested server update and refresh, also publish Solo.html as dist/play.html
on the existing Mountain Escape PvP Site. Verify both served versions. Keep multiplayer private.
Never edit a generated bundle or maintain a second game checkout for solo changes.

Maintain owner review (M14) and release (M13) as separate records. Exclude both from milestones, dependencies, totals and scheduling. Keep ratings and release evidence current. Release requires explicit owner approval.

**Mountain Escape PvP** is the current game name. Mountain traversal, Agility escapes and player-versus-player pursuit drive the design. Give both sides readable route choices. Each pursuer must meet the route requirement. Combat alone never delays Agility travel. Preserve ordinary paths to 12 of the 15 summits.

Mountain Escape PvP centers on the decision to stay for one more resource or escape with the haul. Let players read danger from the skyline, tool motions, nearby traffic and exposed exits. Connect gathering, high ground, pursuit and team survival. A rival can follow only with the required Agility. Keep combat roles useful in the field and in dungeons. Use other games for research only. Create original silhouettes, names, gestures, routes, interfaces and encounters. For each new feature, state the choice it gives a runner, pursuer or teammate.

Riftmarch is the legacy name. Keep existing save keys, server identifiers, filenames and compatibility paths unless a migration is authorized.

Current work includes private implementation, mountain checks, skill animations, adventurers and early castle repairs. Read [field milestones](../../../ex/outputs/Field-review.md) and the [measured mountain plan](../../../ex/outputs/Mountain-plan.md). Hold full M12 tests and release.

For older figures or conflicting instructions, consult [the historical reference register](../../../ex/outputs/HISTORY.md).

For Wilderness tasks, read [the agent instructions](../../../ex/outputs/AGENTS.md) and [the context index](../../../ex/outputs/INDEX.md).
Use `python ../../../ex/outputs/context.py zone 06` from this folder. Load one milestone and the affected records. Keep full datasets and raw HTML out of chat.
For placement, open the district Visual-guide.md and focused [3D atlas](../../../ex/outputs/Wilderness-Atlas.html). Check scale, ground profiles, footprints, lane widths and the appropriate art angle.
For Proposal 09, use 850 × 1,120 world units. CONTRACT.md describes an earlier layout. Verify current runtime behavior against code before changing it.
Use README.md for local operation and THREE-EFFECTS.md for relevant graphics work. The design alone does not authorize changes to the game or a release.

## Lightweight workflow

Use [the full rules](../../../ex/outputs/AGENTS.md) and [startup and recovery](../../../ex/outputs/INDEX.md). Review is read-only. Check scope, progress and dependencies before authorized work. Python verification is required before new imports.
Batch routine edits. Test completed features. Reserve independent reviews for major milestones and comprehensive tests for release. Compare overhead, elevated and player views at visual acceptance.
Keep one working copy and one verified checkpoint. Preserve approved originals. Reuse temporary files. Do not create per-edit archives, backups or reports.
For game work, refresh a single STATE.md at milestones, blockers or handoff. Replace one progress export only after tracker changes. Keep these records in the active game project root.


## Private builds and the review backlog

Consult STATE.md and Milestone-progress.json before starting. Use the private cloud host for builds. Keep changes to one working tree.
During construction, append unfinished owner checks to [Review-backlog.md](Review-backlog.md) at the milestone boundary. Keep preview work separate.
Publish each verified milestone to the private realm. Check the served hash, no-store header, client revision and saved position after reload.
Tell the owner the milestone, completed locations and map coordinates. Use M for private map travel. Do not start an automatic tour.
Reserve public release for separate owner approval. M12 covers formal live tests. Track previews and release separately.

## Mines and dungeons

**Mines give players reasons to stay. Dungeons give players a run to complete.** Both use the same classless 600 ms grid combat. Disable PvP inside both. Both allow multiple attackers. Multi-combat alone does not link enemies or force a group pull.

### Mines are shared adventures

Use RuneScape's underground training and exploration as a reference. Anyone in the shared world can visit through a physical entrance. Preserve alternate exits where they exist. Design for independent solo play alongside other players. A player should be able to spend a session here without a pickaxe.

- Support melee training, repeat kills for rare equipment, elite patrol hunts, fishing, cooking, mining and shortcut discovery. Fishing banks are casting locations.
- Spread ordinary targets into readable camps with quiet branches. Keep independent aggression and individual respawn timers. Do not propagate dungeon alarms or reset a camp when someone enters.
- Preserve deliberate lures, safe spots, flinching and kiting. A player can shoot over a low rail. A melee enemy can flank it. Solid rock blocks shots and sight.
- Make the difference between a quiet training pocket and a guarded crossing visible. Use terrain, patrol motion, ore seams, landmarks and exit markers. Keep cover and firing positions usable.

### Dungeons are private expeditions

Use World of Warcraft's group encounter planning as a reference. Keep our own combat, art, classes of equipment and progression. Preserve private party instances and portal access. Design for teams while allowing solo entry.

- Keep packs close where the encounter requires it. Preserve linked enemies, patrol warnings, interrupts and boss phases. Teach players to choose a pull, control adds, focus a caster, dodge and rescue teammates.
- Make the objective, threats, cover, boss warnings and exit legible. Reward completing encounters and objectives. Keep cleared encounters and reward claims tied to the run. Preserve party loot rules, resurrection and grave recovery. Do not apply private instance rules to shared mines.
- For matched rare gear, use the M12N design minimum of five times the mine drop chance per eligible kill before party distribution. Verify live tables separately. This is not a fivefold personal or hourly guarantee.

### Check guarded routes in both modes

Players must draw aggro when crossing an exposed, guarded lane. Check sight at both steps of a run, including diagonal edges and patrol endpoints. Test a visible runner beside a closer player hidden by rock. Keep safe arrivals, passive training creatures and deliberate cover. Preserve attack reach independently of detection. Verify ordinary solo mine pulls and linked dungeon pulls separately. Report actual bypasses and intentional quiet routes by location.

See [mine design](../../../ex/outputs/Mine-study.md), [underground encounters](../../../ex/outputs/Underground.md) and [reward rules](../../../ex/outputs/M12N.md). The cloud host keeps the matching plans in `../plan` where available.

## Dungeon progression by Wilderness depth

Dungeon design follows the portal’s Wilderness depth. Every dungeon admits 1–5 players. No party minimum or mandatory role. Enforce the same size cap in Solo and multiplayer. Retain membership, key and story gates. Recommend levels for a coordinated party. Standard dungeon enemies are elites from the first room. At the recommended level and gear, a lone player should struggle with even one room and must not complete the dungeon alone. Only a substantially overlevelled player may be able to solo a run, when drops generally offer sale value rather than upgrades. Preserve intelligent pulls, safe spots and scouting. Use linked threats and sustained pressure. Never weaken the run for one entrant or add a headcount gate. Keep shared mines suitable for independent training. Deeper routes add patrols, linked packs, interrupts, mastery synergy and rescues. The deepest objectives can require real teamwork and execution. Keep the same 600 ms grid combat, equipment switching, prayer, food and classless progression throughout. Masteries can start early. Gear uses combined levels. PvP points do not increase combat level. See [M12M progression and pulls](../../../ex/outputs/M12M.md). This design supersedes older party-size tables. Verify the active runtime separately.

## HUD by device

Keep the side-button HUD exclusive to phones and tablets. Preserve the existing desktop HUD layout, sizing and controls. Do not switch desktop users to the touch HUD based on window width. Verify desktop and landscape touch layouts separately with the full HUD visible.

Private versioning on the pinned cloud tree: stage using RIFT_TEST_OUTPUT=../graphics/stage-next node build.mjs and promote with node promote-private.mjs ../graphics/stage-next. Use distinct staging paths. One lead promotes. Never overwrite from Windows or copy older staged files. Verify /private-build and /play. Every new deployment increments the displayed version.

Mountain Escape PvP heavy processing runs only on the verified cloud host in /workspace/mep/v2. From Windows use pwsh.exe -NoProfile -File C:/Users/joshr/.codex/tools/MepCloud.ps1 -Command "cd /workspace/mep/v2 && hostname && node -v" for the project connection. Use this project helper for game work even if PandaCloud.ps1 fails. Run builds, batch analysis, simulations, test suites, browser automation, rendering and encoding there. If disconnected, reconnect or pause heavy jobs. Never fall back to local compute. Keep local work to controls, light checks, device checks and transfers. Pass this rule to all workers.

## Shared change log

Every agent, including leads, subagents, reviewers and the director, must append its own entry to /workspace/mep/v2/CHANGELOG.md on the pinned cloud host before handoff, completion or pause. Log meaningful changes, deployments, reviews and blockers, including read-only findings. Use one UTC line per work batch with agent/team, change or finding, files or locations, verification result, and unresolved issues. Use a single append operation. Never replace another entry or include secrets or player data. Pass this requirement to every worker. If disconnected, queue the entry in the handoff and append after reconnecting. The director records interrupted work with attribution and refreshes the Windows read-only mirror from the cloud at milestones.

## Reference-informed QA

Review the test expectation before grading the game. Use the OSRS Wiki and corroborating RuneScape guides or RuneLite documentation to identify player actions, edge cases and exceptions. Cite the page and edition in QA evidence and distinguish comparisons from approved Mountain Escape rules. Record intentional differences. Do not import external assets, code or exact game designs. Prove failures on a baseline when possible. Keep meaningful assertions and test the actual outcome in Solo and Realm. Report invalid tests separately from game defects and unverified behavior.

Ore is solid ground cover, including after depletion while the rock remains. Players and enemies cannot walk or run through it or cut diagonal corners. A player can mine from a reachable legal position. Ore supports safe spotting against melee enemies while preserving ranged fire across it. Check genuine flanks, solid walls, resource rewards, depletion and respawn separately.

### Use the OSRS Wiki for gameplay decisions

Start with the [Old School RuneScape Wiki](https://oldschool.runescape.wiki/) for each gameplay change. Check the specific mechanic, player choices, requirements, exceptions and rounding before editing. Reuse verified facts during a work batch. Check related pages when a change affects another system. Cross-check calculations with the tools below and test the outcome in Solo and Realm. Cite the relevant pages in the existing QA record. Identify unverified claims and intentional differences.

- [Defence](https://oldschool.runescape.wiki/w/Defence) and [melee accuracy](https://oldschool.runescape.wiki/w/Damage_per_second/Melee) for attack rolls and equipment.
- [Combat pure](https://oldschool.runescape.wiki/w/Combat_pure) for build choices, gear gates, XP allocation and counters.
- [Ranged damage](https://oldschool.runescape.wiki/w/Damage_per_second/Ranged) and [magic damage](https://oldschool.runescape.wiki/w/Damage_per_second/Magic) for style-specific rules.

Keep the owner's rules. Aim for about one tenth of the training time to level 99. Trained Hitpoints cap at 99. Each PvP Hitpoints point adds one HP, including above 99. Preserve decisive matchups, earned weapon requirements, player demand and party dungeons. Keep original game content and art.

### OldSchool.tools references for combat and training

Use these Old School RuneScape calculators as references for Mountain Escape PvP.

- [Melee max hit](https://oldschool.tools/calculators/melee-max-hit)
- [Ranged max hit](https://oldschool.tools/calculators/ranged-max-hit)
- [Magic max hit](https://oldschool.tools/calculators/magic-max-hit)
- [Skill calculators](https://oldschool.tools/calculators/skill)
- [Combat training](https://oldschool.tools/calculators/skill/combat-training)
- [Maximum melee hit formula, OSRS Wiki](https://oldschool.runescape.wiki/w/Maximum_melee_hit)

At 40 Strength with +133 equipment bonus, no set bonus, no potion and no prayer, check 15 Accurate, 16 Aggressive and 15 Defensive. At +129 Accurate, check 14. At +130, check 15.

Compare the same levels, equipment bonuses, stance, boosts, prayer and spell. Record the inputs and displayed result. Check accuracy, damage per second and training time separately. Keep Mountain Escape's faster training, PvP progression and distinct build strengths and weaknesses.

## Private GitHub and dashboard approval
Read the latest CHANGELOG.md and the private repository joshrice171723-creator/mountain-escape-pvp HANDOFF.md before editing. The pinned cloud tree is the live work area. GitHub is a snapshot, not automatic sync. Compare both before applying changes. Never replace newer work from a stale checkout. Record version, revision and changes at handoff. Automated QA remains paused during combat overhaul. QA may propose repairs after resumption but cannot publish without the owner's dashboard approval for the specific change. Do not infer approval from a passed test.
