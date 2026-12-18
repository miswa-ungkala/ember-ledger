// The Auditor: an opponent that reads your habits and commits BEFORE you play.
// Its intent (vault + suit + strength band) is shown honestly on the table,
// so every round is a counter-pick decision, never a coin flip.

import { beatsSuit, counterOf, suitById } from "./deck-and-rng.js";

export const AUDITORS = [
  { name: "AUDITOR MOTH", title: "counts your coins twice", bonus: -1, debtLimit: 14, reads: 1 },
  { name: "AUDITOR VEX", title: "already read your last three hands", bonus: 0, debtLimit: 12, reads: 2 },
  { name: "THE CHIEF AUDITOR", title: "the ledger itself, wearing a coat", bonus: 1, debtLimit: 11, reads: 3 },
];

// What the Auditor believes about you, from your played history.
export function readPlayer(history) {
  const suitCount = { ember: 0, tide: 0, root: 0 };
  const laneCount = [0, 0, 0];
  let flips = 0;
  for (const move of history) {
    suitCount[move.suit]++;
    laneCount[move.lane]++;
    if (move.flipped) flips++;
  }
  const favouriteSuit = Object.entries(suitCount).sort((a, b) => b[1] - a[1])[0][0];
  const favouriteLane = laneCount.indexOf(Math.max(...laneCount));
  return { suitCount, laneCount, flips, favouriteSuit, favouriteLane };
}

// Pick the Auditor's committed card + vault for this round.
// Deterministic: a pure function of state, no hidden randomness.
export function auditorCommit(state) {
  const auditor = AUDITORS[state.auditorIndex];
  const read = readPlayer(state.history);
  const last = state.history[state.history.length - 1];

  // It counters the suit it expects: your last suit (Moth) or your favourite (Vex/Chief).
  const expectedSuit = !last ? "ember"
    : auditor.reads === 1 ? last.suit : read.favouriteSuit;
  const wantedSuit = counterOf(expectedSuit);

  // It defends the vault it is losing most narrowly, else attacks your favourite vault.
  let lane = read.favouriteLane;
  let bestSwing = -Infinity;
  state.vaults.forEach((vault, i) => {
    const swing = vault.player - vault.rival; // positive = you lead, it wants to answer
    const prizeWeight = vault.prize;
    const score = swing * 2 + prizeWeight;
    if (score > bestSwing) { bestSwing = score; lane = i; }
  });
  if (state.round === 1) lane = 1; // opening: contests the middle vault

  // Choose its card: prefer the counter suit, sized to just take the vault.
  const gap = state.vaults[lane].player - state.vaults[lane].rival;
  const target = Math.max(4, gap + 3);
  const scored = state.rivalHand.map((card, index) => {
    let score = -Math.abs(card.power + auditor.bonus - target) * 2;
    if (card.suit === wantedSuit) score += 6;
    if (beatsSuit(card.suit, expectedSuit)) score += 3;
    if (state.round >= 6) score += card.power; // late game: spend the big cards
    return { card, index, score };
  }).sort((a, b) => b.score - a.score || a.index - b.index);
  const pick = scored[0];

  const power = pick.card.power + auditor.bonus;
  const intent = {
    lane,
    suit: pick.card.suit,
    bandLow: Math.max(2, power - 1),
    bandHigh: power + 1,
    readsYou: !last
      ? "no history yet — it opens on the middle vault"
      : `${read.suitCount[expectedSuit]}× ${suitById(expectedSuit).name} from you, so it brings ${suitById(wantedSuit).name}`,
    expectedSuit,
  };
  return { handIndex: pick.index, card: pick.card, lane, power, intent };
}
