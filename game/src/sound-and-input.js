// Ember Ledger v2 — synthesized sound (no audio files), mouse/keyboard
// input, and the crafted screenshot states (?shot=cover|win|loss).
'use strict';

let audioCtx = null;
function tone(freq, at, dur, type, gain) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain || 0.08, audioCtx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + at + dur);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + at);
  osc.stop(audioCtx.currentTime + at + dur);
}

function playSound(state, kind) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { return; }
  if (kind === 'pick') tone(660, 0, 0.09, 'triangle');
  if (kind === 'flip') { tone(440, 0, 0.08, 'sine'); tone(880, 0.07, 0.1, 'sine'); }
  if (kind === 'commit') { tone(196, 0, 0.18, 'triangle', 0.12); tone(392, 0.1, 0.2, 'triangle'); tone(587, 0.2, 0.26, 'sine'); }
  if (kind === 'coin') { tone(988, 0, 0.1, 'square', 0.04); tone(1319, 0.09, 0.16, 'square', 0.04); }
  if (kind === 'bad') { tone(220, 0, 0.22, 'sawtooth', 0.05); tone(185, 0.16, 0.3, 'sawtooth', 0.05); }
  if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.1));
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function bindInput(state) {
  document.querySelectorAll('[data-card]').forEach(el => {
    el.addEventListener('click', () => {
      state.selected = Number(el.dataset.card);
      playSound(state, 'pick');
      renderTable(state);
    });
  });
  document.querySelectorAll('[data-vault]').forEach(el => {
    el.addEventListener('click', () => {
      state.target = Number(el.dataset.vault);
      playSound(state, 'pick');
      renderTable(state);
    });
  });
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('flipBtn', () => { state.flipped = !state.flipped; playSound(state, 'flip'); renderTable(state); });
  on('soundBtn', () => { state.sound = !state.sound; renderTable(state); });
  on('hintBtn', () => {
    const best = hintLine(state);
    if (!best) return;
    state.selected = best.i; state.flipped = best.flipped; state.target = best.vi;
    toast(`Hint: ${best.card.name}${best.flipped ? ' flipped' : ''} → ${state.vaults[best.vi].name} for ${best.value.total}, debt ${best.debt}`);
    playSound(state, 'coin');
    renderTable(state);
  });
  on('undoBtn', () => {
    if (undoPlay(state)) { toast('Play undone. The Auditor pretends not to notice.'); renderTable(state); }
    else toast('Nothing to undo yet.');
  });
  on('commitBtn', () => {
    if (state.screen !== 'play' || !state.hand.length) return;
    const reveal = commitPlay(state);
    playSound(state, reveal.collections ? 'bad' : 'commit');
    renderTable(state);
  });
  on('startBtn', () => { state.screen = 'play'; playSound(state, 'coin'); renderTable(state); });
  on('nextBtn', () => {
    nextRound(state);
    if (state.screen === 'win') playSound(state, 'win');
    if (state.screen === 'loss') playSound(state, 'bad');
    renderTable(state);
  });
  on('againBtn', () => boot(state.seed + 1));
}

document.addEventListener('keydown', e => {
  const state = window.__ember;
  if (!state) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '5' && state.hand[Number(k) - 1]) state.selected = Number(k) - 1;
  else if (k === 'q') state.target = 0;
  else if (k === 'w') state.target = 1;
  else if (k === 'e') state.target = 2;
  else if (k === 'f') { state.flipped = !state.flipped; playSound(state, 'flip'); }
  else if (k === 'm') state.sound = !state.sound;
  else if (k === 'h') { document.getElementById('hintBtn')?.click(); return; }
  else if (k === 'u') { document.getElementById('undoBtn')?.click(); return; }
  else if (k === 'enter') {
    if (state.screen === 'title') state.screen = 'play';
    else if (state.screen === 'play') { commitPlay(state); playSound(state, 'commit'); }
    else if (state.screen === 'reveal') nextRound(state);
    else if (state.screen === 'win' || state.screen === 'loss') { boot(state.seed + 1); return; }
  } else return;
  renderTable(state);
});

// Crafted mid-duel state for the cover: round 4, every system live.
// Built through the same state shape the game itself produces.
function coverState(seed) {
  const state = newMatch(seed);
  state.screen = 'play';
  state.round = 4;
  state.auditorRank = 1;
  state.life = 20;
  state.coins = 4;
  state.debt = 8;
  state.streak = 2;
  state.synced = true;
  const pick = name => {
    const c = CARD_FACES.find(f => f[0] === name);
    return { id: name, name: c[0], suit: c[1], power: c[2], debt: c[3], flipPower: c[4], flipRepay: c[5], art: c[6] };
  };
  state.hand = ['Forge', 'Bramble', 'Sprout', 'Maelstrom', 'Deluge'].map(pick);
  state.vaults[0].yours = [{ ...pick('Harbour'), power: 6 }, { ...pick('Sprout'), power: 7 }];
  state.vaults[0].theirs = [{ ...pick('Thicket'), power: 9 }];
  state.vaults[0].you = 13; state.vaults[0].aud = 9;
  state.vaults[1].theirs = [{ ...pick('Fogbell'), power: 8 }];
  state.vaults[1].you = 0; state.vaults[1].aud = 8;
  state.vaults[2].yours = [{ ...pick('Bramble'), power: 4 }];
  state.vaults[2].theirs = [{ ...pick('Acornvault'), power: 7 }];
  state.vaults[2].you = 4; state.vaults[2].aud = 7;
  state.deck = state.deck.slice(0, 22);
  state.discard = [pick('Sparkpage'), pick('Pondling'), pick('Coalmouse')];
  state.lastSuit = 'root';
  state.selected = 0;
  state.target = 2;
  state.flipped = false;
  state.log = [
    'R3: Harbour 6 → ASH VAULT · Auditor Thicket 9 → ASH VAULT',
    'R2: Current 4 → ROOT VAULT · Auditor Acornvault 7 → ROOT VAULT',
  ];
  planIntent(state);
  state.intent = {
    vault: 0, suit: 'root', band: '7–9',
    read: '3× TIDE from you, so she brings ROOT',
    card: { ...pick('Thicket'), power: 8 },
  };
  return state;
}

function endState(seed, win) {
  const state = coverState(seed);
  state.round = 7;
  state.vaults[0].you = 19; state.vaults[0].aud = 14;
  state.vaults[1].you = win ? 12 : 6; state.vaults[1].aud = 9;
  state.vaults[2].you = 11; state.vaults[2].aud = 15;
  state.debt = win ? 6 : 13;
  state.life = win ? 16 : 8;
  settleLedger(state);
  if (!win) state.screen = 'loss';
  return state;
}

function boot(seed) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const s = Number(params.get('seed') || seed || 7);
  let state;
  if (shot === 'cover') state = coverState(s);
  else if (shot === 'win') state = endState(s, true);
  else if (shot === 'loss') state = endState(s, false);
  else { state = newMatch(s); planIntent(state); }
  window.__ember = state;
  renderTable(state);
}

boot(7);
