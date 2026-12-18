// Ember Ledger v2 — table rendering. One frame shows the whole game:
// rival + intent, three vaults, prediction maths, combos, objectives,
// log, both hands, deck counts and every control.
'use strict';

const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function suitChip(suit) {
  const s = SUITS[suit];
  return `<span class="suit-chip" style="--ink:${s.ink};--wash:${s.wash}">${s.shape} ${s.name}</span>`;
}

function miniCard(card, mine) {
  const s = SUITS[card.suit];
  return `<span class="mini ${mine ? 'mine' : 'theirs'}" style="--ink:${s.ink};--wash:${s.wash}"
    title="${esc(card.name)}">${s.shape}<b>${card.power}</b></span>`;
}

function handCard(state, card, i) {
  const s = SUITS[card.suit];
  const sel = i === state.selected;
  const shown = state.flipped && sel;
  return `<button class="card ${sel ? 'selected' : ''}" data-card="${i}"
      style="--ink:${s.ink};--glow:${s.glow};--wash:${s.wash}"
      aria-label="${esc(card.name)}, ${s.name}, power ${card.power}">
    <span class="card-top"><b class="power">${shown ? card.flipPower : card.power}</b>
      <span class="key">${i + 1}</span></span>
    ${sceneArt(card)}
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-suit">${s.shape} ${s.name} · debt +${card.debt}</span>
    <span class="flip-strip">⇋ FLIP: power ${card.flipPower} · debt −${card.flipRepay}</span>
  </button>`;
}

function vaultPanel(state, v, i) {
  const lead = v.you - v.aud;
  const pct = Math.max(4, Math.min(96, 50 + lead * 6));
  const need = lead > 0 ? `defend: she needs +${lead + 1} to steal`
    : lead < 0 ? `you need +${-lead + 1} here to take the lead`
    : 'tied — next card takes it';
  return `<section class="vault ${i === state.target ? 'target' : ''}" data-vault="${i}"
      style="--tint:${v.tint}">
    <header><span class="vault-key">${v.key}</span><h2>${v.name}</h2></header>
    <p class="prize">🏆 ${v.prize} <em>${v.note}</em></p>
    <div class="vault-score"><span class="you"><small>YOU</small>${v.you}</span>
      <span class="lead">${lead > 0 ? 'YOU LEAD' : lead < 0 ? 'AUDITOR LEADS' : 'TIED'}</span>
      <span class="aud"><small>AUD</small>${v.aud}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="need">${need}</p>
    <div class="vault-cards"><label>HER CARDS</label><div>${v.theirs.map(c => miniCard(c, false)).join('') || '<span class="empty">—</span>'}</div></div>
    <div class="vault-cards"><label>YOUR CARDS</label><div>${v.yours.map(c => miniCard(c, true)).join('') || '<span class="empty">— empty —</span>'}</div></div>
    ${state.intent && state.intent.vault === i ? '<p class="intent-flag">⚠ HER INTENT LANDS HERE</p>' : ''}
    <p class="vault-foot">cards here: you ${v.yours.length} · her ${v.theirs.length}
      · prize <b>${v.prize}</b></p>
  </section>`;
}

function combosPanel(state) {
  const card = state.hand[state.selected];
  const active = card ? cardValue(state, card, state.flipped, state.target).lines
    .map(l => l.combo).filter(Boolean) : [];
  return `<section class="panel combos"><h3>COMBOS</h3><ul>${COMBOS.map(c =>
    `<li class="${active.includes(c.id) ? 'lit' : ''}"><b>${c.label}</b><span>${c.rule}</span>${active.includes(c.id) ? '<em>ACTIVE ✓</em>' : ''}</li>`).join('')}
  </ul></section>`;
}

function objectivesPanel(state) {
  const done = objectiveStates(state);
  return `<section class="panel objectives"><h3>OBJECTIVES · +2 coins each</h3><ul>${
    OBJECTIVES.map((o, i) => `<li class="${done[i] ? 'done' : ''}">${done[i] ? '☑' : '☐'} ${o.label}</li>`).join('')
  }</ul></section>`;
}

function predictionPanel(state) {
  const card = state.hand[state.selected];
  if (!card) return '<section class="panel predict"><h3>IF YOU COMMIT</h3><p>No cards left.</p></section>';
  const v = state.vaults[state.target];
  const value = cardValue(state, card, state.flipped, state.target);
  const after = v.you + value.total;
  const verdict = after > v.aud ? `you would lead ${v.name}`
    : after === v.aud ? `you would tie ${v.name}` : `still behind in ${v.name}`;
  const debt = debtAfter(state, card, state.flipped);
  return `<section class="panel predict"><h3>🔮 IF YOU COMMIT</h3>
    <p class="pred-main">${esc(card.name)} → ${v.name}: <b>${after} vs ${v.aud}</b> — ${verdict}</p>
    <p class="pred-lines">${value.lines.map(l => `${l.label} = ${l.pts}`).join(' · ')}</p>
    <p class="pred-debt ${debt > state.debtLimit ? 'danger' : ''}">Debt after: <b>${debt}/${state.debtLimit}</b>${debt > state.debtLimit ? ' ⚠ COLLECTIONS: life −4!' : ''}</p>
  </section>`;
}

function headerBar(state) {
  const won = state.vaults.filter(v => v.you > v.aud).length;
  return `<header class="topbar">
    <div class="brand"><h1>EMBER LEDGER</h1><p>7 rounds · 3 vaults · 1 debt</p></div>
    <span class="pill">ROUND ${state.round}/7</span>
    <span class="pill">VAULTS ${won}–${state.vaults.filter(v => v.aud > v.you).length}</span>
    <span class="pill gold">● ${state.coins} coins</span>
    <span class="pill">♥ LIFE ${state.life}</span>
    <span class="pill ${state.debt > state.debtLimit ? 'danger' : ''}">DEBT ${state.debt}/${state.debtLimit}</span>
    <span class="pill">DECK ${state.deck.length} · DISCARD ${state.discard.length}</span>
    <button class="pill sound" id="soundBtn">${state.sound ? '🔊 SOUND ON' : '🔇 MUTED'}</button>
  </header>`;
}

function auditorPanel(state) {
  const a = AUDITORS[state.auditorRank];
  const it = state.intent;
  return `<aside class="auditor">
    <div class="aud-head">${auditorPortrait(state.auditorRank)}
      <div><h2>${a.name}</h2><p>${a.title}</p>
      <p class="ladder">${AUDITORS.map((x, i) =>
        `<span class="${i <= state.auditorRank ? 'on' : ''}">${i + 1}</span>`).join('')} ladder</p></div>
    </div>
    <p class="quote">${a.quote}</p>
    <section class="intent"><h3>AUDITOR INTENT — COMMITTED</h3>
      <p>Plays ${suitChip(it.suit)} into <b>${state.vaults[it.vault].name}</b></p>
      <p class="band">strength <b>${it.band}</b> · exact card hidden</p>
      <p class="reads"><b>READS YOU:</b> ${esc(it.read)}.</p>
    </section>
    <section class="panel log"><h3>LEDGER LOG</h3>
      ${state.log.slice(0, 2).map(l => `<p>${esc(l)}</p>`).join('') || '<p>The ledger is blank. For now.</p>'}
    </section>
    <section class="wheel"><h3>COUNTER WHEEL · +2</h3>
      <div class="wheel-row">
        <span style="--ink:${SUITS.ember.ink}">▲ EMBER<small>beats ROOT</small></span><i>›</i>
        <span style="--ink:${SUITS.root.ink}">◆ ROOT<small>beats TIDE</small></span><i>›</i>
        <span style="--ink:${SUITS.tide.ink}">● TIDE<small>beats EMBER</small></span>
      </div>
    </section>
  </aside>`;
}

function handRow(state) {
  const backs = Array.from({ length: 5 }, () => '<span class="back">⚖</span>').join('');
  return `<footer class="handrow">
    <div class="opponent-hand"><div class="backs">${backs}</div>
      <p>her hand hidden · intent shown, honestly</p>
      <div class="you-chip">${playerPortrait()}<span>YOU<br><small>debt duelist</small></span></div>
    </div>
    <div class="hand">${state.hand.map((c, i) => handCard(state, c, i)).join('')}</div>
    <div class="controls">
      <p class="keys">1–5 card · Q/W/E vault · F flip · Enter commit</p>
      <div class="btn-row">
        <button id="flipBtn" class="${state.flipped ? 'on' : ''}">⇋ FLIP ${state.flipped ? 'ON' : 'OFF'}</button>
        <button id="hintBtn">💡 HINT</button>
        <button id="undoBtn">↩ UNDO</button>
      </div>
      <button id="commitBtn">COMMIT ▶</button>
    </div>
  </footer>`;
}

function renderTable(state) {
  const debtPct = Math.min(100, state.debt / state.debtLimit * 100);
  $('#table').innerHTML = `
    ${headerBar(state)}
    <div class="mid">
      ${auditorPanel(state)}
      <div class="vaults">${state.vaults.map((v, i) => vaultPanel(state, v, i)).join('')}</div>
      <aside class="ledger">
        <section class="panel debt-panel"><h3>YOUR LEDGER</h3>
          <p>Debt <b>${state.debt}/${state.debtLimit}</b> — over the limit: collections, life −4</p>
          <div class="debt-bar"><i style="width:${debtPct}%"></i></div>
          <p class="streak">${state.streak > 1 ? `🔥 streak ×${state.streak} — keep the vaults warm` : 'win vaults, mind the debt, flip to repay'}</p>
        </section>
        ${predictionPanel(state)}
        ${combosPanel(state)}
        ${objectivesPanel(state)}
      </aside>
    </div>
    ${handRow(state)}
    ${state.screen === 'title' ? titleScreen(state) : ''}
    ${state.screen === 'reveal' ? revealScreen(state) : ''}
    ${state.screen === 'win' || state.screen === 'loss' ? endScreen(state) : ''}`;
  bindInput(state);
}

function titleScreen(state) {
  const fan = [state.hand[0], state.hand[2], state.hand[4]].filter(Boolean);
  return `<div class="overlay"><section class="sheet title-sheet">
    <h1>EMBER LEDGER</h1>
    <p class="tagline">A 7-round debt duel against an Auditor who reads your habits.</p>
    <div class="fan">${fan.map(c => `<div class="fan-card" style="--ink:${SUITS[c.suit].ink};--wash:${SUITS[c.suit].wash}">${sceneArt(c)}<b>${esc(c.name)}</b><span>${SUITS[c.suit].shape} ${c.power} · debt +${c.debt}</span></div>`).join('')}</div>
    <ul class="rules">
      <li>⚖ <b>Two-sided cards:</b> bold face borrows power on debt, flip face repays it.</li>
      <li>🏆 <b>3 vaults, 3 prizes</b> — coins, healing, debt forgiveness. Win 2 to win.</li>
      <li>👁 <b>She commits first</b> and shows her intent. Counter her suit for +2.</li>
      <li>✦ <b>Combos:</b> SYNC +3 · CHAIN +2 · COUNTER +2 · TRIO +4.</li>
      <li>⚠ <b>Debt over 12</b> triggers collections: life −4.</li>
    </ul>
    <p class="ladder-line">Ladder: ${AUDITORS.map(a => a.name).join(' → ')}</p>
    <button id="startBtn" class="big">OPEN THE LEDGER ▶</button>
    <p class="keys">mouse or keys 1–5 · Q/W/E · F flip · Enter commit · H hint · U undo · M mute</p>
  </section></div>`;
}

function revealScreen(state) {
  const r = state.reveal;
  return `<div class="overlay clear"><section class="sheet reveal-sheet">
    <h2>${esc(r.card.name)} lands for ${r.value.total}</h2>
    <p>${r.value.lines.map(l => `${l.label} = ${l.pts}`).join(' · ')}</p>
    <p>She reveals <b>${esc(r.audCard.name)}</b> ${SUITS[r.audCard.suit].shape} ${r.audCard.power}
       into ${state.vaults[state.intent.vault].name}.</p>
    ${r.collections ? '<p class="danger">⚠ COLLECTIONS! Life −4, debt settled to 8.</p>' : ''}
    <button id="nextBtn" class="big">${state.round >= 7 ? 'CLOSE THE LEDGER ▶' : `ROUND ${state.round + 1} ▶`}</button>
  </section></div>`;
}

function endScreen(state) {
  const win = state.screen === 'win';
  const done = state.objectivesDone || objectiveStates(state);
  return `<div class="overlay"><section class="sheet end-sheet ${win ? 'win' : 'loss'}">
    <div class="end-portrait">${win ? playerPortrait() : auditorPortrait(2)}</div>
    <h1>${win ? '🏆 THE LEDGER IS YOURS' : '⚖ COLLECTED IN FULL'}</h1>
    <p class="tagline">${win
      ? `You took ${state.vaultsWon} of 3 vaults and walked out with ${state.coins} coins.`
      : `The Auditor keeps the vaults. Debt ${state.debt}, life ${state.life}, coins ${state.coins}.`}</p>
    <div class="end-vaults">${state.vaults.map(v =>
      `<span class="${v.you > v.aud ? 'won' : ''}">${v.name}<b>${v.you}–${v.aud}</b>${v.you > v.aud ? '🏆' : ''}</span>`).join('')}</div>
    <ul class="rules">${OBJECTIVES.map((o, i) =>
      `<li>${done[i] ? '☑' : '☐'} ${o.label} ${done[i] ? '+2' : ''}</li>`).join('')}
      <li>● Coins banked: <b>${state.coins}</b> · ♥ Life: <b>${state.life}</b> · Debt: <b>${state.debt}/${state.debtLimit}</b></li>
    </ul>
    <button id="againBtn" class="big">PLAY AGAIN ▶</button>
  </section></div>`;
}
