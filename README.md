# Mountain Escape PvP

The pinned cloud host holds the game source. The private repository holds the corresponding snapshot in **v2**, the shared drivers in **game-lab**, and the local dashboard in **qa**. Read [the handoff](HANDOFF.md) before editing.

## Review calculations without API spending

Open [Math & rules](http://127.0.0.1:48763/#math). The heading identifies the game source used for the calculations. Open **Version details** to see which build was live at collection. Choose a table and search by name or sort a column. Row numbers stay fixed.

For each private promotion, verify the staged source, served client hash and revision. Save the stage’s verified source record in `qa/releases/<number>.json` alongside earlier records. Use the QA source fingerprint, release number, revision UUID and client SHA-256. The desk matches the full fingerprint in each report. Unmatched source stays unverified. Never infer a game version from the QA desk commit or add one to the live build.

The desk stores a compressed report in the ignored local folder. It checks both game and calculator fingerprints. If the report is missing or stale, **Calculate on host** runs the fixed calculations and in-memory checks. It cannot launch a paid session. Keep the six files in `game-lab/math92` identical on the pinned host and in this private repository.

## Run one private QA session

1. Open **Mountain Escape PvP - QA Dashboard** on the desktop. The shortcut opens [QA Headquarters](http://127.0.0.1:48763/) in Chrome.
2. Open **New run**. Paste your brief or load a text file. Leave automatic planning selected for requests that cover several areas.
3. Select the model, thinking level and budget. The planner selects supported calculations and playtests. It sends summaries, flags, requested examples and limitations to the reviewers. Matching calculation tables stay local. API planning and reviews use credits. A manual party test is available under **Custom dungeon**.
4. Choose **Review dungeon run** for a custom party or **Start QA** for other plans. Check the model, thinking level and maximum before confirming. Opening the desk alone cannot start a session.
5. Keep Windows awake with the cloud connection available. **Stop** blocks new work. The current action or request can finish.
6. Open **Agent activity** for decisions, **Bug tracker** for evidence and **Budget** for charges and holds. Reopen earlier reports in **Version history**.

The Start menu shortcut is **Mountain Escape QA Desk**. Run `pwsh -File qa/Dashboard.ps1` if you relocate this checkout. Node 24, PowerShell, Git, GitHub CLI, Chrome and the pinned MepCloud helper must be available. The OpenAI key stays in the Windows user environment. The desk reads only a presence flag. The agent sends requests from Windows after confirmation.

## Scope

The director selects the relevant roles. One request to the selected model can cover several specialties. A separate request reviews findings, large comparisons and fixed issues. The interactive player receives the actual character state and available actions. It chooses short sequences and adjusts after each outcome. Repeated movement, combat ticks, long comparisons and scenario measurements run in game code on the pinned host. They do not require a request per attack.

- **Play the game** uses up to three decisions per session. Hunter and team profiles use disposable Realm players. Other profiles use Solo.
- **Recent changes** focuses on affected systems using saved Git revisions. It excludes large dungeon sweeps. With no baseline, it starts a short character session.
- **Combat & leveling** starts at levels 1–50, then examines higher levels. Timed windows measure sample rates. They cannot establish total time to 99.
- **Graphics, HUD & speed** uses a disposable Solo build, Chromium layouts and camera views. The gallery keeps captures. The API reviews selected frames within budget. Host timing does not predict a specific PC or phone.
- **Economy & crafting** and **Multiplayer** use isolated game logic. Steam matchmaking, remote clients and packet loss need separate qualification.
- **[Custom dungeon](http://127.0.0.1:48763/#custom)** runs one selected dungeon. Choose one to five players, one shared starting level or individual levels from entry to 99, tactics and 1–1,296 attempts per tactic. Check the total, then choose **Review dungeon run**. Only the second confirmation starts the run. One attempt with two tactics means two fights. A repeat of the identical completed plan can reuse the results. Different levels, tactics, party sizes, dungeons or attempt counts create distinct plans.
- **All dungeons** covers all nine minimum entry levels, 1, 3 and 5 players, three tactics, and 16 attempts per combination. Wipes, route stalls and invalid setups are separate.
- **Solo first clears** increases each style by one level after a loss and stops at the first clear. A broken trial stops that search. Level 99 is the ceiling. Ashen Vault ends at the Ledger cache.
- **Full V.92 QA** includes all areas, one selected player profile and both dungeon plans. It can take hours.
- **Retest a fix** requires a Fixed issue with saved evidence. It reuses the recorded job, player actions or single dungeon attempt. The independent reviewer checks the original expectation. The owner closes verified issues.

## Cost and safety

Choose [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra), [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) or [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna). All three support Low, Medium, High, Extra high and Max. Terra and Luna also offer None. The default is Luna Medium. Each confirmation locks one model and thinking level for the entire run at Standard speed. The desk never substitutes another model. Your API project must have access to the selected model.

For custom dungeon runs, the game executes the tactics. The model reviews the saved evidence. Budget and Version history identify the model and thinking level for each run.

The desk uses the selected model’s rates. It reserves an upper estimate before each request. Smaller limits may stop a session before the final report. The cumulative $5 ceiling includes $0.259306 of historical usage and never renews automatically. Estimates use response token counts and the [model rates](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true). Preserve the local ledger and resolve uncertain receipts before another run. Never run a separate copy against the same allowance.

The repository must be private, clean and in sync with main. Check the deployed version separately. If the source changes, reconcile from the pinned cloud source first and reopen the desk. Do not restore the cloud from an older checkout. Only the isolated visual stage may build during QA. The QA agent cannot change the game, deploy a build or use real player saves. There is no recurring schedule.

Current evidence stays on this computer in ignored files under **qa/local** and **qa/qa-***. Earlier reports are under **qa/history**. Preserve **qa/ledger.jsonl** during any transfer. A temporary host can expire. Keep the Windows controller running for the session.
