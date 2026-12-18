# TESTLOG — Ember Ledger v2

- Logic playthrough (headless, hint-bot vs Auditor, seeds 1–200):
  wins 119/200 (59.5%), avg coins 13.2. Command: concatenated
  cards-and-art + match-rules + auditor-brain in Node, played full
  7-round matches through commitPlay/nextRound/settleLedger.
- First balance pass won 5/60 — Auditor power retuned
  (3 + round×0.7 + ladder bonus), re-measured above.
- Screenshots: real renders via headless Chromium at 1280×720 from
  ?shot=cover / title / ?shot=win / ?shot=loss, JPEG ≤256 KiB each:
  01-cover, 02-title, 03-win, 04-loss. Cover reviewed by eye:
  COMBOS fully in frame, objectives visible, no clipped panels.
- Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice, dossier
  868,821 bytes both runs, sha256 identical:
  9497e0233e899ec07132ce0d5496c2cc969e358a267b26ee942b012a93631c38.
- Kit check (local, --worktree, origin = ember-ledger): 7 passed,
  1 failed (transcripts_present — Bos bundles the sessions),
  16 skipped, 5 checked at submission. repo_readme, screenshot_caps,
  entrypoint, entry_vendor, license_osi, snapshot, competition_open
  all pass.

Submit-readiness checklist:
- [x] main.ts authored in this session, entrypoint writes game/ +
      screenshots/ + dossier.json
- [x] README with 3 live make.fun badges + bounty link + referral
- [x] .makefun/owner.json field exactly "wallet"
- [x] LICENSE (MIT) at root
- [x] vendor/makefun-game.ts unchanged from kit
- [x] screenshots are binary JPEGs — Bos: upload via browser, never API
- [ ] submit / repo / wallet — Bos only, with Teja approval
