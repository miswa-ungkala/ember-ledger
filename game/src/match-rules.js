// Ember Ledger v2 — match state, scoring maths and combo rules.
// Seven rounds, three vaults. Totals accumulate in each vault; whoever
// leads a vault when the ledger closes takes its prize.
'use strict';

const COMBOS = [
  { id: 'sync',    label: 'SYNC +3',    rule: 'match a power already in the vault' },
  { id: 'chain',   label: 'CHAIN +2',   rule: 'same suit as your last play' },
  { id: 'counter', label: 'COUNTER +2', rule: 'your suit beats the Auditor’s' },
  { id: 'trio',    label: 'TRIO +4',    rule: 'third card of one suit in a vault' },
];

const OBJECTIVES = [
  { id: 'ash',   label: 'Win the ASH VAULT' },
  { id: 'debt',  label: 'Finish with debt ≤ 12' },
  { id: 'sync',  label: 'Trigger a SYNC combo' },
];

function newMatch(seed) {
  const deck = buildDeck(seed);
  const state = {
    seed, screen: 'title', round: 1, life: 20, coins: 0,
    debt: 4, debtLimit: 12, hand: [], deck, discard: [],
    vaults: VAULTS.map(v => ({ ...v, you: 0, aud: 0, yours: [], theirs: [] })),
    intent: null, selected: 0, flipped: false, target: 2,
    lastSuit: null, log: [], streak: 0, synced: false,
    sound: true, reveal: null, auditorRank: 0, undoStack: [],
  };
  for (let i = 0; i < 5; i++) state.hand.push(state.deck.pop());
  return state;
}

function cardValue(state, card, flipped, vaultIdx) {
  const vault = state.vaults[vaultIdx];
  const base = flipped ? card.flipPower : card.power;
  const lines = [{ label: `${card.name} ${flipped ? 'flipped' : 'bold'}`, pts: base }];
  if (SUITS[card.suit].beats === state.intent.suit) {
    lines.push({ label: 'COUNTER +2', pts: 2, combo: 'counter' });
  }
  if (vault.yours.some(c => c.power === base)) {
    lines.push({ label: 'SYNC +3', pts: 3, combo: 'sync' });
  }
  if (state.lastSuit === card.suit) {
    lines.push({ label: 'CHAIN +2', pts: 2, combo: 'chain' });
  }
  if (vault.yours.filter(c => c.suit === card.suit).length >= 2) {
    lines.push({ label: 'TRIO +4', pts: 4, combo: 'trio' });
  }
  return { total: lines.reduce((a, l) => a + l.pts, 0), lines };
}

function debtAfter(state, card, flipped) {
  return Math.max(0, state.debt + (flipped ? -card.flipRepay : card.debt));
}

function commitPlay(state) {
  const card = state.hand[state.selected];
  const vault = state.vaults[state.target];
  const value = cardValue(state, card, state.flipped, state.target);
  state.undoStack.push(JSON.stringify(snapshot(state)));
  state.hand.splice(state.selected, 1);
  state.discard.push(card);
  vault.yours.push({ ...card, power: state.flipped ? card.flipPower : card.power });
  vault.you += value.total;
  if (value.lines.some(l => l.combo === 'sync')) state.synced = true;
  state.debt = debtAfter(state, card, state.flipped);

  const audCard = state.intent.card;
  state.vaults[state.intent.vault].aud += audCard.power;
  state.vaults[state.intent.vault].theirs.push(audCard);

  const led = vault.you > vault.aud;
  state.streak = led ? state.streak + 1 : 0;
  state.log.unshift(
    `R${state.round}: ${card.name} ${value.total} → ${vault.name}` +
    ` · Auditor ${audCard.name} ${audCard.power} → ${state.vaults[state.intent.vault].name}`);
  state.reveal = { card, value, audCard, vault: state.target };
  state.lastSuit = card.suit;

  if (state.debt > state.debtLimit) {
    state.life -= 4;
    state.log.unshift(`COLLECTIONS! Debt over ${state.debtLimit}: life −4, debt settled to 8.`);
    state.debt = 8;
    state.reveal.collections = true;
  }
  state.screen = 'reveal';
  return state.reveal;
}

function snapshot(state) {
  return {
    round: state.round, life: state.life, coins: state.coins, debt: state.debt,
    hand: state.hand, deck: state.deck, discard: state.discard,
    vaults: state.vaults, lastSuit: state.lastSuit, log: state.log,
    streak: state.streak, synced: state.synced,
  };
}

function undoPlay(state) {
  const raw = state.undoStack.pop();
  if (!raw) return false;
  Object.assign(state, JSON.parse(raw));
  state.screen = 'play';
  state.reveal = null;
  planIntent(state);
  return true;
}

function nextRound(state) {
  state.reveal = null;
  state.flipped = false;
  state.selected = 0;
  if (state.life <= 0) { state.screen = 'loss'; return; }
  if (state.round >= 7) { settleLedger(state); return; }
  state.round += 1;
  state.auditorRank = state.round <= 2 ? 0 : state.round <= 5 ? 1 : 2;
  if (state.deck.length) state.hand.push(state.deck.pop());
  planIntent(state);
  state.screen = 'play';
}

function settleLedger(state) {
  let vaultsWon = 0;
  state.vaults.forEach(v => {
    if (v.you > v.aud) {
      vaultsWon += 1;
      if (v.id === 'ash') state.coins += 6;
      if (v.id === 'tide') { state.coins += 5; state.life = Math.min(24, state.life + 4); }
      if (v.id === 'root') { state.coins += 5; state.debt = Math.max(0, state.debt - 5); }
    }
  });
  state.objectivesDone = [
    state.vaults[0].you > state.vaults[0].aud,
    state.debt <= state.debtLimit,
    state.synced,
  ];
  state.coins += state.objectivesDone.filter(Boolean).length * 2;
  state.vaultsWon = vaultsWon;
  state.screen = vaultsWon >= 2 && state.life > 0 ? 'win' : 'loss';
}

function objectiveStates(state) {
  return [
    state.vaults[0].you > state.vaults[0].aud,
    state.debt <= state.debtLimit,
    state.synced,
  ];
}
