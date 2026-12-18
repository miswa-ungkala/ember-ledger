# ember-ledger

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/miswa-ungkala/ember-ledger/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/miswa-ungkala/ember-ledger/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**EMBER LEDGER — 7-round debt duel vs a card-reading Auditor: 3 vaults, 39 two-sided cards, counter wheel, chain/sync combos, collections.**

The Auditor commits its card before you play, and its intent is written on the
table: which vault, which suit, what strength — and what it read in your last
hands. Every card you own is two-sided: face up it is strong (power 2–10) but
adds debt; flipped it is weak yet pays debt down. Debt over the limit means
collections (life −4). Counter the Auditor's suit for +2, chain same-suit cards
in a vault for +2, match a power already there for SYNC +3. After 7 rounds the
higher total takes each of the 3 vaults (ties stay with the Auditor); win 2 of
3 and out-coin it to advance through three auditors to own the ledger.

Controls: click a card (1–5), pick a vault (Q/W/E), flip with F or double-click,
commit with Enter or the COMMIT button. The prediction panel shows the exact
maths before you commit. Deterministic seeded decks; no network, no libraries.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in / verify the dossier exactly as the grader builds it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots (1280×720, real renders of the game): `screenshots/01-cover.jpg`
(mid-duel cover), `02-title.jpg`, `03-win.jpg`, `04-loss.jpg`, reproducible via
the `?shot=` states listed in `shots.json`. See `TESTLOG.md` for playthrough
evidence and `SELF_REVIEW.md` for design reasoning.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sg70sg70&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards · referral: https://make.fun/r/sg70sg70</sub>
