// The Auditor thinks back: it reads the suits you keep playing and
// telegraphs its intent, so every round is a mind game, not a coin flip.
import { SUITS } from './deck-and-suits.js';
import { scorePlay } from './vault-duel-rules.js';

const COUNTER_OF = { ember: 'tide', tide: 'thorn', thorn: 'ember', star: 'star' };

export function readPlayer(state) {
  const counts = {};
  for (const s of state.playedSuits) counts[s] = (counts[s] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top) return { suit: null, count: 0, text: 'READS YOU: no pattern yet — first stamp is free.' };
  return {
    suit: top[0],
    count: top[1],
    text: `READS YOU: ${top[1]}× ${SUITS[top[0]].name} played — it brings ${SUITS[COUNTER_OF[top[0]]].name}.`,
  };
}

// What the Auditor plans to do, shown on screen before you commit.
export function auditorIntent(state) {
  const read = readPlayer(state);
  const wanted = read.suit ? COUNTER_OF[read.suit] : null;
  const pool = wanted ? state.foeHand.filter((c) => c.suit === wanted) : [];
  const card = (pool.length ? pool : state.foeHand).slice().sort((a, b) => b.value - a.value)[0];
  if (!card) return { card: null, vaultIdx: 0, text: 'AUDITOR INTENDS: nothing left to stamp.' };
  let vaultIdx = 0;
  let best = -1;
  state.vaults.forEach((v, i) => {
    const gain = scorePlay(state, card, i, 'foe').total + (v.foeTotal <= v.myTotal ? 4 : 0);
    if (gain > best) { best = gain; vaultIdx = i; }
  });
  return {
    card,
    vaultIdx,
    text: `AUDITOR INTENDS: ${SUITS[card.suit].name} ${card.value} → Vault ${state.vaults[vaultIdx].id} (+${scorePlay(state, card, vaultIdx, 'foe').total})`,
    read: wanted && card.suit !== wanted
      ? `READS YOU: ${read.count}× ${SUITS[read.suit].name} — no ${SUITS[wanted].name} in hand, it improvises.`
      : read.text,
  };
}

export function auditorMove(state) {
  // Mostly follows its telegraphed intent; sometimes pivots to the
  // vault you just threatened, which is exactly what a debt collector does.
  const intent = auditorIntent(state);
  if (!intent.card) return null;
  return { card: intent.card, vaultIdx: intent.vaultIdx };
}
