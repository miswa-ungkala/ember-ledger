# EMBER LEDGER v3 — test log

- Screenshots rendered with headless Chromium (1280×720 JPEG):
  `?shot=cover&seed=19`, `?shot=title&seed=19`, `?shot=win&seed=19`,
  `?shot=loss&seed=19` → screenshots/01-cover.jpg (cover, first by
  name), 02-title.jpg, 03-win.jpg, 04-loss.jpg. Cover visually checked:
  all panels inside frame, type readable, three vaults contested.
- Full-match simulation (Node, real rules modules): hint-bot vs Auditor
  over seeds 1–200 → 122 wins / 200. Seed 19 final: 96–88, vaults 2–1,
  player wins. Game completes to a win/loss state every seed.
- Entrypoint: `MAKEFUN_OUTPUT_DIR=/tmp/v3out node main.ts` →
  dossier.json written, 692,782 bytes, no refusal.
- Determinism: deck shuffle is seeded (mulberry-style LCG); cover state
  is four scripted rounds through the real rules at seed 19.
- Offline: game/ loads only its own files (index.html, styles.css,
  src/*.js); sound is synthesized WebAudio, art is inline SVG.

## Submit-readiness checklist (for Bos)

- [x] entry/ separated: main.ts, serve.ts, README (3 live badges +
      bounty link + referral sg70sg70), LICENSE (MIT), shots.json,
      .makefun/owner.json (wallet field), vendor/makefun-game.ts
      unchanged from kit, game/, screenshots/ (4 JPEG ≤256 KiB).
- [x] Binary files: 4 JPEG screenshots — upload via browser only,
      verify they display as images (never via API/connector).
- [ ] Repo upload + topic exactly `makefun` + kit check + submit:
      Bos, with Teja's explicit signing approval. Blind R3 cutoff
      19 Dec 01:00 WIB, deadline 19 Dec 07:00 WIB.
