// EMBER LEDGER v3 — the duel rules.
// Seven rounds. Each round you stake one card into one of three vaults,
// then the Auditor answers. Win two vaults (or the bigger total) to
// burn your debt; lose and the ledger keeps you.
import { SUITS, buildDeck } from './deck-and-suits.js';

export const VAULTS = [
  { id: 'A', name: 'VAULT A · COAL', bonus: 'Ember +2 here' },
  { id: 'B', name: 'VAULT B · HARBOR', bonus: 'Tide +2 here' },
  { id: 'C', name: 'VAULT C · GARDEN', bonus: 'Thorn +2 here' },
];
const HOME_SUIT = { A: 'ember', B: 'tide', C: 'thorn' };

export function newMatch(seed = 7) {
  const deck = buildDeck(seed);
  return {
    seed,
    round: 1,
    maxRounds: 7,
    deck,
    hand: deck.splice(0, 5),
    foeHand: deck.splice(0, 5),
    discard: [],
    vaults: VAULTS.map((v) => ({ ...v, mine: [], foe: [], myTotal: 0, foeTotal: 0 })),
    ink: 6,
    chain: 0,
    lastSuit: null,
    streak: 0,
    playedSuits: [],
    log: ['The Auditor opens the ledger. Seven rounds to burn your debt.'],
    phase: 'play', // play | over
    winner: null,
    selected: null,
    history: [],
  };
}

// Score one card landing in a vault: face value plus every readable bonus.
export function scorePlay(state, card, vaultIdx, side) {
  const vault = state.vaults[vaultIdx];
  const mine = side === 'me';
  const myPile = mine ? vault.mine : vault.foe;
  const foePile = mine ? vault.foe : vault.mine;
  const parts = [{ label: 'value', pts: card.value }];
  if (HOME_SUIT[vault.id] === card.suit) parts.push({ label: 'home vault', pts: 2 });
  const foeTop = foePile[foePile.length - 1];
  if (foeTop && SUITS[card.suit].beats === foeTop.suit) parts.push({ label: 'counter', pts: 3 });
  if (card.suit === 'star') parts.push({ label: 'star audit', pts: 2 });
  if (myPile.some((c) => c.suit === card.suit)) parts.push({ label: 'pair', pts: 4 });
  if (mine && state.lastSuit === card.suit) parts.push({ label: 'chain', pts: 2 + state.chain });
  const total = parts.reduce((a, p) => a + p.pts, 0);
  return { total, parts };
}

export function applyPlay(state, card, vaultIdx, side) {
  const vault = state.vaults[vaultIdx];
  const { total, parts } = scorePlay(state, card, vaultIdx, side);
  const stamped = { ...card, scored: total };
  if (side === 'me') {
    vault.mine.push(stamped);
    vault.myTotal += total;
    state.hand = state.hand.filter((c) => c.id !== card.id);
    state.chain = state.lastSuit === card.suit ? state.chain + 1 : 0;
    state.lastSuit = card.suit;
    state.playedSuits.push(card.suit);
    state.ink = Math.min(9, state.ink - card.cost + 2);
  } else {
    vault.foe.push(stamped);
    vault.foeTotal += total;
    state.foeHand = state.foeHand.filter((c) => c.id !== card.id);
  }
  const bonus = parts.filter((p) => p.label !== 'value').map((p) => `${p.label} +${p.pts}`).join(', ');
  state.log.unshift(
    `${side === 'me' ? 'You' : 'Auditor'} staked ${SUITS[card.suit].name} ${card.value} in Vault ${vault.id} = ${total}${bonus ? ` (${bonus})` : ''}.`,
  );
  return total;
}

export function drawUp(state) {
  while (state.hand.length < 5 && state.deck.length) state.hand.push(state.deck.pop());
  while (state.foeHand.length < 5 && state.deck.length) state.foeHand.push(state.deck.pop());
}

export function totals(state) {
  return {
    me: state.vaults.reduce((a, v) => a + v.myTotal, 0),
    foe: state.vaults.reduce((a, v) => a + v.foeTotal, 0),
    myVaults: state.vaults.filter((v) => v.myTotal > v.foeTotal).length,
    foeVaults: state.vaults.filter((v) => v.foeTotal > v.myTotal).length,
  };
}

export function finishIfDone(state) {
  if (state.round <= state.maxRounds) return false;
  const t = totals(state);
  state.phase = 'over';
  state.winner = t.myVaults !== t.foeVaults ? (t.myVaults > t.foeVaults ? 'me' : 'foe') : t.me >= t.foe ? 'me' : 'foe';
  state.log.unshift(state.winner === 'me' ? 'DEBT BURNED. The ledger closes in your favour.' : 'The Auditor stamps your page: DEBT REMAINS.');
  return true;
}

// Best legal play by simulated gain — powers the on-screen HINT maths.
export function bestHint(state) {
  let best = null;
  for (const card of state.hand) {
    if (card.cost > state.ink) continue;
    state.vaults.forEach((vault, i) => {
      const { total } = scorePlay(state, card, i, 'me');
      const swing = total + (vault.myTotal + total > vault.foeTotal && vault.myTotal <= vault.foeTotal ? 6 : 0);
      if (!best || swing > best.swing) best = { card, vaultIdx: i, total, swing };
    });
  }
  return best;
}

export function snapshot(state) {
  return JSON.stringify({ ...state, history: [] });
}
export function restore(state, snap) {
  const back = JSON.parse(snap);
  Object.assign(state, back);
}
