// Deterministic screenshot states, reached by playing real moves through
// the engine (never by painting a fake board): cover, title, win, loss.

import { newMatch, playRound, previewMove } from "./match-engine.js";

// A greedy-but-debt-aware bot: used for shots and for node playthrough tests.
export function botMove(state) {
  let best = null;
  state.playerHand.forEach((card, handIndex) => {
    for (let lane = 0; lane < 3; lane++) {
      for (const flipped of [false, true]) {
        const p = previewMove(state, handIndex, lane, flipped);
        const vault = state.vaults[lane];
        const leadBefore = vault.player - vault.rival;
        const leadAfter = p.playerTotal - p.rivalTotalHere;
        // Vaults are won by leading, not by margin: spread, flip leads, avoid overkill.
        let score = p.bonuses.length * 3;
        if (leadBefore <= 0 && leadAfter > 0) score += 26 + vault.prize * 2; // take a vault
        else if (leadBefore > 0 && leadAfter > 0) score += Math.max(0, 10 - leadBefore); // defend thin leads
        else score += Math.min(p.power, 6); // chip at a lost vault only cheaply
        if (leadAfter > 12) score -= (leadAfter - 12) * 2; // overkill wastes cards
        if (lane === state.commit.lane && p.counter) score += 4;
        if (state.round >= 6 && leadAfter > 0) score += 8; // late: lock vaults in
        score -= Math.max(0, p.debtAfter - state.debtLimit + 4) * 3;
        if (flipped && state.debt >= 7) score += 6;
        if (flipped && state.debt <= 3) score -= 8;
        if (!best || score > best.score) best = { handIndex, lane, flipped, score };
      }
    }
  });
  return best;
}

export function playBotMatch(seed, auditorIndex = 0) {
  const state = newMatch(seed, auditorIndex);
  const moves = [];
  while (state.phase === "play") {
    const move = botMove(state);
    moves.push({ round: state.round, ...move });
    playRound(state, move.handIndex, move.lane, move.flipped);
  }
  return { state, moves };
}

// Cover: mid-duel, round 4, vaults contested, debt live, intent readable.
export function coverState() {
  const state = newMatch(48, 1); // Auditor Vex; seed 48 contests all 3 vaults, debt live
  for (let r = 0; r < 3; r++) {
    const move = botMove(state);
    playRound(state, move.handIndex, move.lane, move.flipped);
  }
  return state;
}

// Win / loss: search fixed seeds for a real bot match with that ending.
export function endingState(wantWin) {
  for (let seed = 1; seed < 400; seed++) {
    const { state } = playBotMatch(seed, wantWin ? 2 : 2);
    if (wantWin && (state.phase === "champion" || state.phase === "won")) return state;
    if (!wantWin && state.phase === "lost") return state;
  }
  return playBotMatch(7, 2).state;
}
