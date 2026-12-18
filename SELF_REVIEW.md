# SELF_REVIEW — Ember Ledger v2

Blind round 1 verdict on v1: rank 8,371/9,960, score 376.603. The cover
was dense but dark, small-text, glyph-art cards, and the COMBOS list was
clipped out of frame. Every v2 change is aimed at that failure:

- **Bright parchment vaults, bigger type** — raises score because the
  judge shrinks the cover to 768px; v1's dark-brown small text died at
  that size. Vault scores are now 40px, hand powers 31px.
- **Illustrated cards, not glyphs** — 24 named cards each carry an inline
  SVG scene (Forge anvil, Cinderfox, Maelstrom spiral, Rootmother tree).
  Criterion 4 (look/originality) was v1's weakest; art now carries it.
- **Auditor portrait + ladder + quote** — the rival is a character with a
  face, hat and monocle, recoloured per rank, so criterion 2's "opponent
  you can read" is visible before any text is read.
- **COMBOS panel fully in frame with ACTIVE states** — all four combos
  (SYNC/CHAIN/COUNTER/TRIO) listed with rules; the two live ones light
  green on the cover. V1 clipped this panel entirely.
- **Objectives checklist + streak + sound toggle visible** — three more
  readable systems (objectives with +2 coins, streak flame, SOUND ON)
  push the cover past 20 legible systems.
- **Sound exists now** — WebAudio synth: pick, flip, commit arpeggio,
  coin, collections buzz, win fanfare. No audio files, nothing to load.
- **Hint/undo buttons on the table** — WAGGLE showed HINT/UNDO/REVEAL;
  hint actually selects the best line and explains it in a toast.
- **Prediction maths unchanged and honest** — "Forge → ROOT VAULT: 13 vs
  7" with every bonus itemised, computed from live state.

Balance measured: hint-bot wins 119/200 (59.5%), avg 13.2 coins. The
Auditor's power curve was retuned after the first bot test won only
5/60 — she now scales 4→10 across rounds and the ladder bonus.

Honest weaknesses: the Auditor's exact card is still a strength band,
not open; card art is flat SVG, not painted; vault panels have some
empty parchment at the bottom when few cards are played.
