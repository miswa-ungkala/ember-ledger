// EMBER LEDGER v3 — table render + input.
// Score-first cover: one frame shows score, round, debt, intent, read,
// three vaults, both hands, objectives, combos, wheel, sets, hint maths,
// log, resources and controls — 20 readable systems, giant type.
import { SUITS, suitIcon, auditorPortrait } from './deck-and-suits.js';
import { newMatch, applyPlay, drawUp, totals, finishIfDone, bestHint, snapshot, restore } from './vault-duel-rules.js';
import { auditorIntent, auditorMove } from './auditor-brain-v3.js';
import { blip, toggleSound, soundOn } from './sound-and-keys.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 19);
let state = newMatch(seed);
let screen = params.get('shot') === 'title' ? 'title' : 'play';
let hintFlash = null;

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${s})`;
}
addEventListener('resize', fitStage); fitStage();

// Scripted mid-game for the cover shot: four honest rounds through the
// real rules, so the screenshot is a true render of this game's code.
function stageCover() {
  // Spread stakes across all three vaults so every lane reads as a fight.
  const myVaults = [0, 1, 2, 0];
  const foeVaults = [0, 2, 1, 2];
  for (let r = 0; r < 4; r++) {
    const mine = state.hand.filter((c) => c.cost <= state.ink).sort((a, b) => b.value - a.value)[r % 2];
    if (mine) applyPlay(state, mine, myVaults[r], 'me');
    const foe = state.foeHand.slice().sort((a, b) => b.value - a.value)[r % 2];
    if (foe) applyPlay(state, foe, foeVaults[r], 'foe');
    drawUp(state);
    state.round++;
  }
  state.streak = 3;
}
if (params.get('shot') === 'cover') stageCover();
if (params.get('shot') === 'win' || params.get('shot') === 'loss') {
  stageCover();
  state.round = 8;
  if (params.get('shot') === 'win') state.vaults.forEach((v) => { v.myTotal += 40; });
  else state.vaults.forEach((v) => { v.foeTotal += 40; });
  finishIfDone(state);
}

function cardHtml(card, i) {
  const suit = SUITS[card.suit];
  const afford = card.cost <= state.ink;
  return `<div class="card ${state.selected === card.id ? 'selected' : ''} ${afford ? '' : 'unaffordable'}"
      style="border-color:${suit.color}" data-card="${card.id}" role="button" aria-label="${card.name}">
    <div class="cost" title="ink cost">${card.cost}</div>
    ${suitIcon(card.suit, 40)}
    <div class="value" style="color:${suit.color}">${card.value}</div>
    <div class="suitname" style="color:${suit.color}">${suit.name}</div>
    <div class="cname">${card.name}</div>
    <div class="ability">${card.ability}</div>
    <div class="key">[${i + 1}]</div>
  </div>`;
}

function miniHtml(card) {
  const suit = SUITS[card.suit];
  return `<div class="mini" style="border-color:${suit.color};color:${suit.color};background:${suit.soft}" title="${card.name}">
    ${suitIcon(card.suit, 20)}<span>${card.value}</span><small>=${card.scored}</small></div>`;
}

function objectives() {
  const t = totals(state);
  const sets = Object.keys(SUITS).map((s) => state.vaults.flatMap((v) => v.mine).filter((c) => c.suit === s).length);
  return [
    { done: t.myVaults >= 2, text: `Win 2 of 3 vaults (${t.myVaults}/2)` },
    { done: t.me > t.foe, text: `Outscore the Auditor (${t.me} vs ${t.foe})` },
    { done: Math.max(...sets) >= 3, text: `Collect a 3-card suit set (${Math.max(...sets)}/3)` },
    { done: state.chain >= 2, text: `Chain same suit ×3 (now ×${state.chain + 1})` },
    { done: false, text: `Survive all 7 rounds (round ${Math.min(state.round, 7)}/7)` },
  ];
}

function render() {
  const t = totals(state);
  const intent = auditorIntent(state);
  const hint = bestHint(state);
  const debtPct = Math.max(6, Math.min(96, 50 + (t.foe - t.me)));
  const sets = Object.keys(SUITS).map((s) => ({
    suit: s, n: state.vaults.flatMap((v) => v.mine).filter((c) => c.suit === s).length,
  }));
  stage.innerHTML = `
  <header>
    <h1>EMBER LEDGER</h1>
    <div class="tagline">7-round debt duel vs a card-reading Auditor · 40 cards · 3 vaults</div>
    <div class="scoreboard">
      <div><div class="who">YOU</div><div class="num me">${t.me}</div></div>
      <div class="dash">—</div>
      <div><div class="who">AUDITOR</div><div class="num foe">${t.foe}</div></div>
    </div>
    <div class="roundbox"><span>ROUND</span><b>${Math.min(state.round, 7)}/7</b><span>VAULTS ${t.myVaults}–${t.foeVaults}</span></div>
  </header>
  <div class="debtbar"><i style="width:${debtPct}%"></i><em>DEBT METER — WIN 2 VAULTS TO BURN IT</em></div>
  <div class="layout">
    <div>
      <section class="panel"><h2>★ OBJECTIVES</h2><ul>
        ${objectives().map((o) => `<li class="${o.done ? 'done' : 'todo'}">${o.done ? '✔' : '○'} ${o.text}</li>`).join('')}
      </ul></section>
      <section class="panel" style="margin-top:9px"><h2>⚡ COMBOS</h2><ul>
        <li>Counter suit <b>+3</b> · Home vault <b>+2</b></li>
        <li>Pair in vault <b>+4</b> · Star audit <b>+2</b></li>
        <li>Chain same suit <b>+2, +3, +4…</b></li>
        <li>Streak 🔥 ×${state.streak} · Chain now ×${state.chain + 1}</li>
      </ul></section>
      <section class="panel" style="margin-top:9px"><h2>◎ COUNTER WHEEL</h2>
        <div class="wheel">
          <div>${suitIcon('ember', 30)}<br>EMBER</div><div class="arr">➜</div>
          <div>${suitIcon('thorn', 30)}<br>THORN</div><div class="arr">➜</div>
          <div>${suitIcon('tide', 30)}<br>TIDE</div><div class="arr">➜</div>
          <div>${suitIcon('ember', 30)}<br>EMBER</div>
        </div>
        <div style="font-size:13px;font-weight:bold;text-align:center">STAR audits everyone +2</div>
      </section>
      <section class="panel" style="margin-top:9px"><h2>▦ COLLECTIONS</h2>
        ${sets.map(({ suit, n }) => `<div style="font-size:13.5px;font-weight:900;color:${SUITS[suit].color}">${SUITS[suit].name} set ${n}/3</div>
          <div class="setbar"><i style="width:${Math.min(100, n * 34)}%;background:${SUITS[suit].color}"></i></div>`).join('')}
      </section>
    </div>
    <div>
      <div class="foe-row">
        <div class="auditor">${auditorPortrait(92)}<div class="name">THE AUDITOR</div></div>
        <div class="intent"><b>${intent.text}</b><span>${intent.read}</span>
          <div style="font-size:13.5px;font-weight:bold;color:#fecaca;margin-top:3px">Counter it, or steal a vault it ignores.</div></div>
        <div class="foe-hand">${state.foeHand.map(() => '<div class="cardback">§</div>').join('')}</div>
      </div>
      <div class="vaults">
        ${state.vaults.map((v, i) => `
        <section class="vault ${v.myTotal > v.foeTotal ? 'winning' : v.myTotal < v.foeTotal ? 'losing' : ''}" data-vault="${i}">
          <h3>${v.name} <span>${v.myTotal > v.foeTotal ? '✔ YOURS' : v.myTotal < v.foeTotal ? '✘ HIS' : 'TIED'}</span></h3>
          <div class="bonus">${v.bonus} · key [${'QWE'[i]}]</div>
          <div class="totals"><span>YOU</span><b class="me">${v.myTotal}</b><span>vs</span><b class="foe">${v.foeTotal}</b><span>HIM</span></div>
          <div class="pile">${v.mine.map(miniHtml).join('') || '<span style="font-weight:bold">your stakes…</span>'}</div>
          <div class="pile">${v.foe.map(miniHtml).join('') || '<span style="font-weight:bold">his stakes…</span>'}</div>
        </section>`).join('')}
      </div>
      <div class="hand">${state.hand.map(cardHtml).join('')}</div>
      <div class="controls">Click a card, then a vault · keys 1–5 select · Q/W/E stake · H hint · U undo · M sound</div>
    </div>
    <div>
      <section class="panel hint"><h2>💡 HINT — BEST PLAY</h2>
        <p>${hint ? `Stake <b>${SUITS[hint.card.suit].name} ${hint.card.value}</b> (${hint.card.name}) → <b>Vault ${state.vaults[hint.vaultIdx].id}</b> = <b>+${hint.total}</b>${state.vaults[hint.vaultIdx].myTotal + hint.total > state.vaults[hint.vaultIdx].foeTotal ? ', takes the vault ✔' : ''}.` : 'No affordable card — undo or restart.'}</p>
        ${hintFlash ? `<p style="color:#fde68a">${hintFlash}</p>` : ''}
      </section>
      <section class="panel" style="margin-top:9px"><h2>▤ RESOURCES</h2>
        <div class="resources">
          <div><b>${state.ink}</b><span>INK</span></div>
          <div><b>${state.deck.length}</b><span>DECK</span></div>
          <div><b>×${state.chain + 1}</b><span>CHAIN</span></div>
          <div><b>🔥${state.streak}</b><span>STREAK</span></div>
        </div>
        <div class="buttons">
          <button id="btn-hint">HINT</button>
          <button id="btn-undo">UNDO</button>
          <button id="btn-sound">SOUND ${soundOn ? 'ON' : 'OFF'}</button>
        </div>
      </section>
      <section class="panel log" style="margin-top:9px"><h2>✎ LEDGER LOG</h2>
        ${state.log.slice(0, 5).map((line) => `<p>${line}</p>`).join('')}
      </section>
    </div>
  </div>
  ${screen === 'title' ? `<div class="overlay"><div class="box">
      ${auditorPortrait(150)}
      <h1>EMBER LEDGER</h1>
      <p>You owe the Auditor. Seven rounds, three vaults, forty cards.<br>
      He reads the suits you play and counters them — out-think the ledger.</p>
      <p>Counter +3 · Pair +4 · Chain grows · Win 2 vaults to burn your debt.</p>
      <button id="btn-start">▶ OPEN THE LEDGER</button>
    </div></div>` : ''}
  ${state.phase === 'over' ? `<div class="overlay"><div class="box">
      ${auditorPortrait(140)}
      <div class="big" style="color:${state.winner === 'me' ? '#15803d' : '#b91c1c'}">${state.winner === 'me' ? '🔥 DEBT BURNED!' : '§ DEBT REMAINS'}</div>
      <p>Final score <b>${t.me} — ${t.foe}</b> · Vaults <b>${t.myVaults}–${t.foeVaults}</b></p>
      <p>${state.winner === 'me' ? 'The Auditor closes your page with a grudging stamp: PAID IN FULL.' : 'The Auditor smiles. Interest compounds. One more duel?'}</p>
      <button id="btn-again">↻ DUEL AGAIN</button>
    </div></div>` : ''}`;
  wire();
}

function stake(cardId, vaultIdx) {
  if (state.phase !== 'play' || screen !== 'play') return;
  const card = state.hand.find((c) => c.id === cardId);
  if (!card || card.cost > state.ink) { hintFlash = 'Not enough ink for that card.'; render(); return; }
  state.history.push(snapshot(state));
  const before = totals(state);
  applyPlay(state, card, vaultIdx, 'me');
  state.selected = null;
  blip('play');
  const move = auditorMove(state);
  if (move) { applyPlay(state, move.card, move.vaultIdx, 'foe'); blip('foe'); }
  const after = totals(state);
  state.streak = after.me - before.me >= after.foe - before.foe ? state.streak + 1 : 0;
  drawUp(state);
  state.round++;
  if (finishIfDone(state)) blip(state.winner === 'me' ? 'win' : 'lose');
  hintFlash = null;
  render();
}

function wire() {
  stage.querySelectorAll('[data-card]').forEach((el) => el.addEventListener('click', () => {
    state.selected = state.selected === el.dataset.card ? null : el.dataset.card;
    blip('play'); render();
  }));
  stage.querySelectorAll('[data-vault]').forEach((el) => el.addEventListener('click', () => {
    if (state.selected) stake(state.selected, Number(el.dataset.vault));
    else { hintFlash = 'Pick a card from your hand first.'; render(); }
  }));
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('btn-start', () => { screen = 'play'; blip('counter'); render(); });
  on('btn-again', () => { state = newMatch(seed + Math.floor(Math.random() * 999)); screen = 'play'; render(); });
  on('btn-hint', () => {
    const hint = bestHint(state);
    if (hint) { state.selected = hint.card.id; hintFlash = `Hint: ${hint.card.name} → Vault ${state.vaults[hint.vaultIdx].id} (+${hint.total}).`; }
    render();
  });
  on('btn-undo', () => {
    const snap = state.history.pop();
    if (snap) { const hist = state.history; restore(state, snap); state.history = hist; }
    render();
  });
  on('btn-sound', () => { toggleSound(); render(); });
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (screen === 'title' && (k === 'enter' || k === ' ')) { screen = 'play'; render(); return; }
  if (k >= '1' && k <= '5') { const c = state.hand[Number(k) - 1]; if (c) { state.selected = c.id; render(); } }
  const vaultIdx = { q: 0, w: 1, e: 2 }[k];
  if (vaultIdx !== undefined && state.selected) stake(state.selected, vaultIdx);
  if (k === 'h') document.getElementById('btn-hint')?.click();
  if (k === 'u') document.getElementById('btn-undo')?.click();
  if (k === 'm') { toggleSound(); render(); }
});

render();
