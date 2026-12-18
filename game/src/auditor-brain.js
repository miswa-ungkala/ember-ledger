// Ember Ledger v2 — the Auditor: a rival who commits first, shows an
// honest intent, and visibly reads your habits before countering them.
'use strict';

const AUDITORS = [
  { name: 'AUDITOR VEX',     title: 'junior clerk of debts',   bonus: 0, quote: '“I already read your last three hands.”' },
  { name: 'AUDITOR THICKET', title: 'keeper of root accounts', bonus: 1, quote: '“Every loan leaves a root. I follow roots.”' },
  { name: 'CHIEF AUDITOR',   title: 'the ledger itself',       bonus: 2, quote: '“Bring me a number I have not seen.”' },
];

function readPlayerHabit(state) {
  const played = state.vaults.flatMap(v => v.yours);
  if (!played.length) return { suit: 'tide', note: 'no habit yet — she probes with TIDE' };
  const counts = { ember: 0, tide: 0, root: 0 };
  played.forEach(c => { counts[c.suit] += 1; });
  const favourite = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const counter = Object.keys(SUITS).find(s => SUITS[s].beats === favourite);
  return {
    suit: counter,
    note: `${counts[favourite]}× ${SUITS[favourite].name} from you, so she brings ${SUITS[counter].name}`,
  };
}

function planIntent(state) {
  const auditor = AUDITORS[state.auditorRank];
  const read = readPlayerHabit(state);
  const rng = mulberry32(state.seed * 97 + state.round * 131);
  // She defends the vault you lead most, else raids the richest one.
  let vault = 0, bestLead = -99;
  state.vaults.forEach((v, i) => {
    const lead = v.you - v.aud;
    if (lead > bestLead) { bestLead = lead; vault = i; }
  });
  if (state.round === 1) vault = 2;
  const power = Math.min(11, Math.round(3 + state.round * 0.7 + auditor.bonus + rng() * 2));
  const pool = CARD_FACES.filter(f => f[1] === read.suit);
  const face = pool[Math.floor(rng() * pool.length)];
  state.intent = {
    vault, suit: read.suit, read: read.note,
    band: `${power - 1}–${power + 1}`,
    card: {
      id: 900 + state.round, name: face[0], suit: read.suit, power,
      debt: 0, flipPower: power, flipRepay: 0, art: face[6],
    },
  };
  return state.intent;
}

function hintLine(state) {
  let best = null;
  state.hand.forEach((card, i) => {
    [false, true].forEach(flipped => {
      state.vaults.forEach((v, vi) => {
        const value = cardValue(state, card, flipped, vi);
        const debt = debtAfter(state, card, flipped);
        const vault = state.vaults[vi];
        const before = vault.you - vault.aud;
        const after = before + value.total;
        // Taking a vault beats padding one you already hold; spreading
        // across prizes beats stacking a single mountain of points.
        let score = value.total * 0.6;
        if (before <= 0 && after > 0) score += 16;
        if (before > 0) score -= Math.min(10, before);
        if (vi === state.intent.vault) score += 3;
        score -= Math.max(0, debt - state.debtLimit) * 3;
        score -= flipped ? 0 : card.debt * 0.4;
        if (!best || score > best.score) best = { i, flipped, vi, value, debt, score, card };
      });
    });
  });
  return best;
}
