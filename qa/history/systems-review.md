# Independent QA adjudication — V.92

**Verdict:** The evidence supports broadly functional gameplay systems, with a significant Realm starter-area accessibility concern and several pronounced PvP matchup imbalances. None of the three failing suite assertions establishes a current gameplay defect.

## 1. Regression suites

**26/29 passed (89.7%); 3 require test reconciliation.**

| Suite | Adjudication |
|---|---|
| Progression | Outdated expectation: Skyhold Warden is now 52 HP, not 180. |
| PvP tempo | Invalid simulation: missing integer `worldTick` prevents the clocked double-eat mechanic. Expected 2.2-second cooldown is unsupported by controlled results. |
| Craft | Invalid fixture: subtracting 30 from 10 HP creates a dead character at −20 HP. Eating correctly fails. |

These are test failures, not verified player-facing regressions. Subsequent assertions in interrupted suites remain unverified.

Networking, character persistence, trading, equipment, dungeon access, recovery, prayer and health migration passed their reported checks.

## 2. Significant gameplay findings

**Realm starter accessibility — strongest concern.**

- Solo: 21 nearby active creatures, four eligible; nearest level-one wolf at 6.5 units.
- Realm: 10 nearby active creatures, zero eligible; nearest low-level creature at 145.2 units.
- Realm has 2,889 roster entries versus Solo's 1,287, but substantially worse local beginner access in this sample.

Starter kits cannot be reclaimed, and food cannot be purchased without gold. The deliberately emptied bag retained equipped melee capability. This demonstrates potential recovery friction, **not a proven softlock**: town regeneration exists, and natural depletion/recovery was not exercised.

Both skill routes reached Mining 16/Smithing 19 in 380.4 seconds Solo and 374.4 Realm. Both crafted steel swords but correctly failed to equip them at Attack 1 against the Attack 5 requirement.

## 3. PvP balance signals

**1,056 zero-stake duels; 22 configurations; 17 draws; zero stalls.**

Notable outcomes (wins–losses–draws):

- Level 32 maul vs close: **1–46–1**; vs mail: **0–48–0**.
- Level 46 ranger vs kite: **47–1–0**.
- Duelist vs ranger: **44–4–0**.
- Finisher vs tank: **3–45–0**.
- Pure vs ranger: **42–6–0**; vs tank: **9–38–1**.
- Level 58 openMaul vs marksman: **35–13–0**; vs tank60: **11–37–0**.

The level-32 maul's 1/96 win record is particularly severe, but its 15/71/1 build differs substantially from both opponents. Weapon strength alone cannot be isolated. Results establish scripted matchup asymmetry, not population-wide class rankings.

## 4. Blackpine Keep

Matched seeds 102–105; food includes earned supplies.

| Starting level/tactic | Clears | Survivors by seed | Mean party meals used |
|---|---:|---|---:|
| 20 direct | 0/4 | 0,0,0,0 | 97.0 |
| 20 team | 1/4 | 3,0,0,0 | 100.0 |
| 25 direct | 0/4 | 0,0,0,0 | 110.75 |
| 25 team | 4/4 | 4,3,2,5 | 58.75 |
| 35 team | 2/2 | 5,5 | 28.0 |

Level 20 achieved **1/8 overall**, matching owner acceptance; coordinated parties reached Marshal Venn every time. Level 25 achieved **4/8 overall**, with coordinated parties averaging 3.5 survivors and consuming 41.25% fewer meals than level-20 teams. All four level-25 direct parties died at Captain Vey.

The observed distinction between tactics is substantial. XP remained live; these are starting-level comparisons, not fixed-level trials. Small samples preclude reliable long-run clearance probabilities.

## 5. Mechanics and verification limits

- Three damage granted 12 focused melee/ranged XP plus four HP XP; balanced melee split 4/4/4 plus four HP. Magic granted six plus four HP. Zero damage granted nothing.
- Intentional rounded-up 10% thresholds: levels 2/5/10/20/50/99 require 9/39/116/447/10,134/1,303,444 XP.
- Food healed seven; fish tiers one/five healed four/16. Roast restored 6→11 HP, consuming one.
- Food-first combinations produced 3.0-second attack cooldown; fish-first blocked immediate ordinary food. Timing-dependent consumption matched across modes; town regeneration complicates HP-only interpretation.

**Not verified:** external internet hosting, production concurrency, representative human PvP, unscripted beginner recovery, or comprehensive natural combat XP progression. Damage probes used synthetic actors; hosted-world evidence was loopback only.