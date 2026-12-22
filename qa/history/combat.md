# Mountain Escape PvP — V.92 Candidate QA

**Verdict: High-risk early progression; insufficient evidence of a hard blocker.** All 10 engine trials are valid. Both full-population trials demonstrated progression, followed by substantial death losses and limited subsequent progress. Intentional PvP danger and equipment loss are not themselves defects.

## Ranked findings

### 1. Rival pressure can overwhelm starter progression
**Severity: High | Confidence: High for observed effects; medium for generalization**

- **09 — Full Solo:** First kill at 125.4s. Pip killed the character at 244.8s and 348s. Finished at 360s with one kill, combat 3, zero gold and no food.
- **02, 04, 05, 07, 08 — Near:** Pip caused all nine deaths. All five characters died before their first kill; four never achieved one.
- **01, 03, 06 — Local:** All three achieved first kills within 54.6–59.4s, without deaths.

Players may spend their opening minutes surviving rival attacks rather than training. Single-combat rejection messages support interference, but sampled events cannot establish continuous denial. Near exaggeration remains possible; Realm did not reproduce a rival death.

### 2. First death severely reduces immediate recovery options
**Severity: High | Confidence: High for loss; low for recoverability**

All seven characters experiencing death finished with only a hatchet in recorded inventory, an equipped weapon, zero food and zero gold.

- **09:** Lost 41 items and 3 gold at 244.8s.
- **10:** Ironpine wolf killed the character at 236.4s, dropping 51 items and 12 gold.
- **04, 05, 07:** Lost 40 items each; stopped for missing ammunition within 12.6–13.2s of death.

This affects PvE deaths too. However, **08** killed a wolf at 225s after two deaths and purchased food at 253.8s. Recovery is demonstrably possible in some circumstances. Manual retrieval and alternate supplies remain untested.

### 3. Ammunition-dependent progression exhausts available cash
**Severity: High | Confidence: High locally; unverified in full builds**

- **03:** Two kills, Ranged 9; purchased 12 arrows for 12 gold. Exhausted arrows at 262.2s.
- **06:** Five kills, Magic 8; purchased 36 runes for 36 gold. Exhausted runes at 393.6s.

Both survived but ended with zero gold. Neither demonstrates an absolute supply shortage. **04/05** cannot distinguish purchasing policies: both died before purchasing anything.

### 4. Progression and upgrades vary substantially by environment
**Severity: Medium | Confidence: High for observations; low for causation**

**01** achieved 15 kills, combat 12, helmet upgrade at 86.4s and 105 remaining gold by 480s. Only **1/10** trials recorded an upgrade.

**09/10** achieved one/two kills and combat 3/4 respectively by 360s. Realm reached the field at 150s versus Solo’s 27.6s. Different routes, populations and exposure times prevent an engine-mode comparison.

## Next four controls — priority order

| Priority | Requested control |
|---|---|
| 1 | Full Solo, identical north route and paired seeds, nearby rival aggression enabled versus disabled. Record attack ownership and rejected monster engagements. |
| 2 | Full Solo/Realm, controlled first death; compare ordinary recovery against deliberate retrieval and available free replacement supplies. Measure time to next kill. |
| 3 | Full Solo/Realm balanced melee, matched route, camp and 360s **after field arrival**. Compare kills, XP, upgrades and deaths across paired seeds. |
| 4 | Full Solo ranged/mage, paired ammo versus food policies under matched rival exposure. Track exact ammunition consumption, loot income, purchasable alternatives and next successful attack after shortage. |

**Evidence limitation:** Bot termination is not player lockout. Deduplicated event samples, uncertain meal accounting and limited seed coverage preclude stronger conclusions.