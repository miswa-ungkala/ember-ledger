# TESTLOG — Ember Ledger (best-card-game-20261218-0000)

Built fresh in the hunter session that started after the bounty opened
(18 Dec 2026, ~07:10 WIB). Entry fee re-checked via
`GET https://make.fun/api/competitions/best-card-game-20261218-0000/requirements`:
`entry_fee: null`, deliverable `bundle` (not `recording_ids`).

## Engine playthroughs (node, real engine, greedy bot)

Command: `node --input-type=module -e "import {playBotMatch} from './game/src/shot-states.js'; ..."`

- seed 7 vs Auditor Moth: **won 11–5 coins**, life 24, debt 12. Rounds:
  Oldwood 8→TIDE, Cinder 2→ASH, Thicket 9→TIDE, Pyre flipped 3→ROOT,
  Brazier 7→ASH, Wildfire 8→ROOT, Forge 6→ASH.
  Vaults ASH 15–14, TIDE 17–15, ROOT 11–12.
- seed 48 vs Auditor Vex: lost 5–11, collections fired once (debt over 12,
  life −4), vaults 22–27 / 0–8 / 21–19.
- seed 3 vs Chief Auditor: lost 5–11, three flipped cards played.
- Balance, 300 bot matches per auditor: Moth 196/300 bot wins (65%),
  Vex 97/300 (32%), Chief 40/300 (13%) — a real ladder, first match winnable.

## Determinism (two grader-style runs)

```
MAKEFUN_OUTPUT_DIR=/tmp/ember-out1 node main.ts   # dossier.json 575003 bytes
MAKEFUN_OUTPUT_DIR=/tmp/ember-out2 node main.ts   # dossier.json 575003 bytes
diff -r /tmp/ember-out1 /tmp/ember-out2           # DETERMINISTIC (no diff)
sha256 dossier.json (both runs):
959a9caf80ceb9d4f7c663d929e3fc377aabc8cb9a1421ebcc452dec225de4b6
```

## Kit check

`node cli/makefun.mjs check --repo <entry> --worktree` from the unpacked kit:
**6 passed, 1 failed, 17 skipped, 5 checked at submission.**
Passes include entrypoint (node22), screenshot_caps (4 files, largest
155,256 B ≤ 262,144, long side ≤1280, short side ≥480), entry_vendor
(vendor/makefun-game.ts byte-identical to kit starter, sha256
dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
The one failure is `transcripts_present` — expected: the boss bundles the
sessions at submit time. Counted lines reported by check: 722 (750 whole
deliverable, 28 kit starter lines left out).

## Screenshots (headless Chromium, 1280×720, real renders via ?shot= states)

- `screenshots/01-cover.jpg` 155,256 B — round 4/7 vs Auditor Vex, all three
  vaults contested (13–9, 0–8, 4–7), intent + READS YOU + counter wheel +
  prediction maths + debt 8/12 + 5-card hand with flip lines. Cover is the
  first file by name. Readable at 300 px: vault totals, hand powers, debt and
  intent survive; small log text does not (accepted, it is not load-bearing).
- `screenshots/02-title.jpg` 94,332 B — title + rules + auditor ladder.
- `screenshots/03-win.jpg` 75,691 B — LEDGER MASTER champion screen, 11–5.
- `screenshots/04-loss.jpg` 74,145 B — audited/emptied loss screen.
All ≤256 KiB, long side 1280, short side 720. States are reached by playing
real bot moves through the engine (shot-states.js), never painted fakes.

## Submit-readiness checklist

- [x] main.ts authored fresh (46 lines, not the starter), imports vendored buildDossier
- [x] README with 3 live make.fun badges for slug best-card-game-20261218-0000,
      bounty link, referral https://make.fun/r/sg70sg70
      (badge repo path assumes miswa-ungkala/ember-ledger — boss: create the
      repo with that name or update the two rank/reward badge URLs)
- [x] LICENSE (MIT) at root
- [x] .makefun/owner.json with field exactly "wallet"
- [x] entry/ separated from dev/kit; game/ has no network references
- [x] GitHub About topic must be exactly "makefun" (boss, at repo creation)
- [x] Binary files present: 4 JPEG screenshots — push via git/browser upload,
      NEVER via API/connector file creation (base64 double-encode corrupts)
- [ ] Transcripts bundle + signing + submit: boss, after Teja approves
