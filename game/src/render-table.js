// Ember Ledger rendering: the whole game state on one lamplit table.
// Every number shown is live engine state — intent, prediction, debt, chains.

import { SUITS, suitById } from "./deck-and-rng.js";
import { AUDITORS } from "./rival-auditor-ai.js";
import { ROUNDS, previewMove, vaultsWon } from "./match-engine.js";

const $ = (id) => document.getElementById(id);
const suitSpan = (id) => {
  const s = suitById(id);
  return `<span style="color:${s.color}">${s.glyph} ${s.name}</span>`;
};

export function renderTopbar(state) {
  const debtDanger = state.debt >= state.debtLimit - 3;
  $("topbar").innerHTML = `
    <div class="logo">EMBER LEDGER<small>7 ROUNDS · 3 VAULTS · 1 DEBT</small></div>
    <span class="pill">ROUND <b>${Math.min(state.round, ROUNDS)}/${ROUNDS}</b></span>
    <span class="pill">VAULTS <b>${vaultsWon(state)}–${3 - vaultsWon(state)}</b></span>
    <span class="pill">🪙 <b>${state.coins}</b> vs <b>${state.rivalCoins}</b></span>
    <span class="pill">♥ LIFE <b>${state.life}</b></span>
    <span class="pill ${debtDanger ? "danger" : ""}">DEBT <b>${state.debt}/${state.debtLimit}</b></span>
    <span class="spacer"></span>
    <span class="pill">DECK <b>${state.deck.length}</b> · DISCARD <b>${state.discard.length}</b></span>`;
}

export function renderIntentPanel(state) {
  const auditor = AUDITORS[state.auditorIndex];
  const intent = state.commit.intent;
  const vault = state.vaults[intent.lane];
  const wheel = SUITS.map((s) =>
    `<div><span class="glyph" style="color:${s.color}">${s.glyph}</span>${s.name}<br>beats ${suitById(s.beats).name}</div>`
  ).join('<div class="arrow">›</div>');
  $("left-panel").innerHTML = `
    <div class="panel" style="height:100%">
      <h3>⚖ ${auditor.name} — ${state.auditorIndex + 1}/3</h3>
      <p><i>“${auditor.title}”</i> · card bonus ${auditor.bonus >= 0 ? "+" : ""}${auditor.bonus}</p>
      <h3 style="margin-top:12px">AUDITOR INTENT — COMMITTED</h3>
      <p class="big-intent">Plays ${suitSpan(intent.suit)}<br>
        into ${vault.name}<br>strength ${intent.bandLow}–${intent.bandHigh}</p>
      <div class="reads-you"><b>READS YOU:</b> ${intent.readsYou}.</div>
      <h3>COUNTER WHEEL · +2</h3>
      <div class="wheel">${wheel}</div>
      <h3 style="margin-top:10px">COMBOS</h3>
      <p><b style="color:#ffd97a">CHAIN +2</b> same suit as last card there<br>
         <b style="color:#ffd97a">SYNC +3</b> power matches a card there<br>
         <b style="color:#ffd97a">FLIP ⇅</b> weak, pays debt down</p>
    </div>`;
}

const miniCard = (card, justPlayed) => {
  const s = suitById(card.suit);
  return `<div class="mini ${card.flipped ? "flipped" : ""} ${justPlayed ? "just-played" : ""}"
    style="border-color:${s.color}" title="${card.name}">
    <span class="g" style="color:${s.color}">${s.glyph}</span><span class="v">${card.scored}</span></div>`;
};

export function renderVaults(state, ui) {
  $("vaults").innerHTML = state.vaults.map((vault, i) => {
    const total = Math.max(1, vault.player + vault.rival);
    const lead = vault.player > vault.rival ? "YOU LEAD" : vault.player === vault.rival ? "TIED — AUDITOR KEEPS TIES" : "AUDITOR LEADS";
    const last = state.lastReveal;
    return `<article class="vault ${ui.lane === i ? "selected" : ""} ${state.commit.lane === i ? "intent-target" : ""}"
        data-lane="${i}" role="button" aria-label="${vault.name}">
      <span class="vault-key">${"QWE"[i]}</span>
      ${state.commit.lane === i ? '<span class="intent-flag">⚖ AUDITOR → HERE</span>' : ""}
      <h2>${vault.name}</h2>
      <div class="prize">🏆 ${vault.prizeLabel}</div>
      <div class="note">${vault.note}</div>
      <div class="score-line"><span class="you">YOU <span class="num">${vault.player}</span></span>
        <span style="font-size:12px;color:#d8b98a">${lead}</span>
        <span class="aud"><span class="num">${vault.rival}</span> AUD</span></div>
      <div class="lead-bar"><i style="width:${(vault.player / total) * 100}%"></i></div>
      <div style="text-align:center;font-size:13px;color:#ffd97a;margin-top:4px">${
        vault.player > vault.rival ? `defend: Auditor needs +${vault.player - vault.rival + 1} to steal it`
        : `you need +${vault.rival - vault.player + 1} here to take the lead`}</div>
      <div class="mini-row"><span class="side-label">AUDITOR'S CARDS</span>
        ${vault.rivalCards.map((c, j) => miniCard(c, last && last.rivalLane === i && j === vault.rivalCards.length - 1)).join("") || '<span style="color:#8a6a44">— empty —</span>'}</div>
      <div class="mini-row"><span class="side-label">YOUR CARDS</span>
        ${vault.playerCards.map((c, j) => miniCard(c, last && last.lane === i && j === vault.playerCards.length - 1)).join("") || '<span style="color:#8a6a44">— empty —</span>'}</div>
    </article>`;
  }).join("");
}

export function renderLedgerPanel(state, ui) {
  const preview = state.phase === "play"
    ? previewMove(state, ui.card, ui.lane, ui.flipped) : null;
  const debtPct = Math.min(100, (state.debt / state.debtLimit) * 100);
  $("right-panel").innerHTML = `
    <div class="panel" style="height:100%">
      <h3>📒 YOUR LEDGER</h3>
      <p>Debt <b>${state.debt}/${state.debtLimit}</b> — over the limit: collections, ♥ −4</p>
      <div class="meter"><i style="width:${debtPct}%"></i></div>
      ${preview ? `<h3>🔮 IF YOU COMMIT</h3>
      <p class="hint-math">${preview.card.name} → ${state.vaults[ui.lane].name}:<br>
        ${preview.playerTotal} vs ${preview.rivalTotalHere} — ${preview.verdict}</p>
      ${preview.bonuses.map((b) => `<p class="bonus">★ ${b}</p>`).join("")}
      <p>Debt after: <b>${preview.debtAfter}/${state.debtLimit}</b>${preview.collections ? ' <b style="color:#ff5147">⚠ COLLECTIONS!</b>' : ""}</p>` : ""}
      <h3 style="margin-top:10px">LEDGER LOG</h3>
      <ul class="log">${state.log.slice(0, 5).map((line) => `<li>${line}</li>`).join("")}</ul>
    </div>`;
}

export function renderHand(state, ui) {
  const auditor = AUDITORS[state.auditorIndex];
  const backs = state.rivalHand.map(() => '<div class="card-back">⚖</div>').join("");
  const cards = state.playerHand.map((card, i) => {
    const s = suitById(card.suit);
    const flipped = ui.flipped && ui.card === i;
    return `<div class="card dealt ${ui.card === i ? "selected" : ""} ${flipped ? "flipped" : ""}"
        data-card="${i}" style="border-color:${s.color};animation-delay:${i * 60}ms" role="button"
        aria-label="${card.name}">
      <span class="corner" style="color:${s.color}">${flipped ? card.flipPower : card.power}<small>${s.glyph}</small></span>
      <span class="key">${i + 1}</span>
      <div class="art" style="color:${s.color}">${s.glyph}</div>
      <div class="name">${card.name}</div>
      <div class="face-line">${s.name} · ${flipped ? `pays debt −${card.flipPays}` : `debt +${card.debt}`}</div>
      <div class="flip-line">⇅ FLIP: power ${card.flipPower} · debt −${card.flipPays}</div>
    </div>`;
  }).join("");
  $("hand-row").innerHTML = `
    <div class="rival-strip">
      <div class="who">⚖ ${auditor.name}<small>hand hidden — intent shown, honestly</small></div>
      ${backs}<span class="pill">${state.rivalHand.length} cards</span>
      <div class="controls">
        <span>1–5 card · Q/W/E vault · F flip · Enter commit</span>
        <button id="flip-btn" class="${ui.flipped ? "on" : ""}">⇅ FLIP ${ui.flipped ? "ON" : "OFF"}</button>
        <button id="commit-btn">COMMIT ▶</button>
      </div>
    </div>
    <div class="hand">${cards}</div>`;
}

export function renderAll(state, ui) {
  renderTopbar(state);
  renderIntentPanel(state);
  renderVaults(state, ui);
  renderLedgerPanel(state, ui);
  renderHand(state, ui);
}
