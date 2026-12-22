## Mountain Escape PvP V.92 — Independent visual QA

**Overall verdict: Hold for desktop resize verification.** The normal desktop layout is broadly functional visually, but the smaller desktop viewport shows a significant HUD regression.

| Severity | Image(s) | Finding |
|---|---|---|
| **High** | **2** | **Desktop HUD disappears on resize.** The minimap, status indicators, location information and action bar visible in image 1 are no longer visible. A large blank brown region replaces the action area. This substantially reduces combat and navigation information. |
| **High** | **2** | **Inventory dominates the reduced viewport.** The right panel extends almost the full screen height, consuming roughly 36% of the width. Combined with the bottom HUD, this considerably restricts the visible playfield. |
| **Medium** | **1, 3, 5** | **Small HUD typography.** Action-slot numbers, item quantities, skill names and several status labels are difficult to distinguish at the supplied viewing scale. Chat is comparatively readable, although only a short message is demonstrated. |
| **Medium** | **3** | **Skills panel appears vertically clipped.** The lowest visible skill row runs into the bottom navigation strip. Confirm whether additional skills are accessible by scrolling and whether navigation overlaps skill hit targets. |
| **Medium** | **5** | **Bank obscures chat.** The bank window covers most of the chat area. Inventory and deposit controls remain visible, but simultaneous banking and chat monitoring are compromised. |
| **Low / verify** | **4** | The Mining book cuts through the next item at the lower edge. This may be normal scrollable-list clipping, but scrolling affordance is unclear. |

### Positive observations

- **1, 3:** Desktop HUD visually returns after restoring the viewport.
- **4:** Mining clearly communicates current/trained level, XP, next unlock, equipment, resources, level requirements and locked states without requiring quests or guides.
- **5:** Deposit/withdraw tabs, capacity counters, carried inventory and item deposit controls are distinguishable.

### Confirmation required

- Repeat resize/restore cycles; check desktop input mode, HUD visibility, layout bounds and action hotkeys.
- Verify scrolling and pointer hit targets in Skills, Mining and inventory.
- Test populated inventory, bank withdrawals, quantity selection and longer chat messages.

**Still-image limitation:** Missing controls are not proven unusable. Frame rate, flicker, transition stability and interaction reliability cannot be established from these captures.