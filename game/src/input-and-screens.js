// Ember Ledger input + screens: title, table play, win / loss / champion.
// Mouse and keyboard both play the whole game; ?shot= renders fixed states.

import { newMatch, playRound } from "./match-engine.js";
import { AUDITORS } from "./rival-auditor-ai.js";
import { renderAll } from "./render-table.js";
import { botMove, coverState, endingState } from "./shot-states.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
let state = newMatch(seed, 0);
let ui = { card: 0, lane: 1, flipped: false };
let screen = "title"; // title | play | end

const overlay = document.getElementById("overlay");

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

const ladderHtml = (current) => `<div class="ladder">${AUDITORS.map((a, i) =>
  `<span class="${i < current ? "done" : i === current ? "now" : ""}">${i < current ? "✓ " : ""}${a.name}</span>`
).join("")}</div>`;

function showTitle() {
  screen = "title";
  renderAll(state, ui);
  overlay.className = "show";
  overlay.innerHTML = `<div class="sheet">
    <h1>EMBER LEDGER</h1>
    <h2>7 ROUNDS · 3 VAULTS · EVERY STRONG CARD IS A LOAN</h2>
    <p>The Auditor has already committed its card — vault, suit and strength
       are written on the table. Read it. Counter it. Mind what you owe.</p>
    <div class="rules-grid">
      <div class="rule"><b>▲ EMBER beats ◆ ROOT beats ● TIDE beats ▲</b><br>
        Countering the Auditor's suit in its vault scores <b>+2</b>. Chain same-suit
        cards for +2, match a power already in a vault for SYNC +3.</div>
      <div class="rule"><b>⇅ EVERY CARD FLIPS</b><br>
        Face up: power 2–10, but debt climbs. Flipped: weak, yet pays debt down.
        Debt over the limit means collections — ♥ −4, no appeal.</div>
      <div class="rule"><b>🏆 WIN 2 OF 3 VAULTS</b><br>
        After 7 rounds the higher total takes each vault's prize. Ties stay with
        the Auditor. Beat all three auditors to own the ledger.</div>
    </div>
    <p>Click a card (1–5), pick a vault (Q/W/E), flip with F, commit with Enter.</p>
    <button id="start-btn">OPEN THE LEDGER ▶</button>
    ${ladderHtml(state.auditorIndex)}
  </div>`;
  document.getElementById("start-btn").onclick = () => {
    overlay.className = ""; screen = "play"; renderAll(state, ui); wireTable();
  };
}

function showEnd() {
  screen = "end";
  renderAll(state, ui);
  const won = state.phase === "won" || state.phase === "champion";
  const headline = state.phase === "champion" ? "🏆 LEDGER MASTER"
    : won ? "🏆 VAULTS TAKEN" : "⚖ AUDITED. EMPTIED.";
  const vaultLines = state.vaults.map((v) =>
    `${v.name} ${v.player}–${v.rival}`).join(" · ");
  overlay.className = "show";
  overlay.innerHTML = `<div class="sheet">
    <h1>${headline}</h1>
    <h2>${AUDITORS[state.auditorIndex].name} · ROUND ${Math.min(state.round, 7)}/7</h2>
    <p>${state.endReason}</p>
    <div class="final-score">🪙 ${state.coins} — ${state.rivalCoins} · ♥ ${state.life} · DEBT ${state.debt}/${state.debtLimit}</div>
    <p>${vaultLines}${state.marginBonus ? ` · margin bonus +${state.marginBonus}` : ""}</p>
    <button id="next-btn">${state.phase === "champion" ? "PLAY AGAIN (NEW SEED) ▶"
      : won ? `FACE ${AUDITORS[state.auditorIndex + 1].name} ▶` : "REMATCH THE AUDITOR ▶"}</button>
    ${ladderHtml(state.phase === "champion" ? 3 : state.auditorIndex + (won ? 1 : 0))}
  </div>`;
  document.getElementById("next-btn").onclick = () => {
    const nextAuditor = state.phase === "champion" ? 0
      : won ? state.auditorIndex + 1 : state.auditorIndex;
    state = newMatch(seed + state.auditorIndex + (won ? 1 : 13), nextAuditor);
    ui = { card: 0, lane: 1, flipped: false };
    overlay.className = ""; screen = "play"; renderAll(state, ui); wireTable();
  };
}

function commit() {
  if (screen !== "play" || state.phase !== "play") return;
  playRound(state, ui.card, ui.lane, ui.flipped);
  ui = { card: 0, lane: state.commit ? state.commit.lane : 1, flipped: false };
  if (state.phase !== "play") showEnd();
  else { renderAll(state, ui); wireTable(); }
}

function wireTable() {
  document.querySelectorAll("[data-card]").forEach((el) => {
    el.onclick = () => { ui.card = Number(el.dataset.card); renderAll(state, ui); wireTable(); };
    el.ondblclick = () => { ui.flipped = !ui.flipped; renderAll(state, ui); wireTable(); };
  });
  document.querySelectorAll("[data-lane]").forEach((el) => {
    el.onclick = () => { ui.lane = Number(el.dataset.lane); renderAll(state, ui); wireTable(); };
  });
  const flip = document.getElementById("flip-btn");
  const commitBtn = document.getElementById("commit-btn");
  if (flip) flip.onclick = () => { ui.flipped = !ui.flipped; renderAll(state, ui); wireTable(); };
  if (commitBtn) commitBtn.onclick = commit;
}

addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (screen === "title" && (key === "enter" || key === " ")) {
    document.getElementById("start-btn")?.click(); return;
  }
  if (screen === "end" && key === "enter") {
    document.getElementById("next-btn")?.click(); return;
  }
  if (screen !== "play") return;
  if (key >= "1" && key <= "5") ui.card = Math.min(Number(key) - 1, state.playerHand.length - 1);
  else if (key === "q") ui.lane = 0;
  else if (key === "w") ui.lane = 1;
  else if (key === "e") ui.lane = 2;
  else if (key === "f") ui.flipped = !ui.flipped;
  else if (key === "enter") { commit(); return; }
  else return;
  renderAll(state, ui); wireTable();
});

// Screenshot states: real engine states, fixed seeds, no animation surprises.
const shot = params.get("shot");
if (shot === "cover") {
  state = coverState();
  const best = botMove(state); // show the strongest line selected, prediction live
  ui = { card: best.handIndex, lane: best.lane, flipped: best.flipped };
  screen = "play"; renderAll(state, ui); wireTable();
} else if (shot === "win" || shot === "loss") {
  state = endingState(shot === "win");
  ui = { card: 0, lane: 1, flipped: false };
  showEnd();
} else {
  showTitle();
}
