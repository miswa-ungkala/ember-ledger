// Ember Ledger match engine: 7 rounds, 3 vaults, one debt ledger.
// Pure state transitions (no DOM), so node tests can play whole matches.

import { beatsSuit, shuffledDeck, suitById } from "./deck-and-rng.js";
import { AUDITORS, auditorCommit } from "./rival-auditor-ai.js";

export const ROUNDS = 7;
export const VAULT_DEFS = [
  { name: "ASH VAULT", prize: 6, prizeLabel: "6 coins", note: "the loud money" },
  { name: "TIDE VAULT", prize: 5, prizeLabel: "5 coins + heal 4", note: "mercy, priced" },
  { name: "ROOT VAULT", prize: 5, prizeLabel: "5 coins + debt −5", note: "forgiveness, itemised" },
];

export function newMatch(seed = 7, auditorIndex = 0) {
  const deck = shuffledDeck(seed * 1000 + auditorIndex * 37 + 11);
  const state = {
    seed, auditorIndex, round: 1, phase: "play", // play | won | lost | champion
    deck, discard: [],
    playerHand: deck.splice(0, 5),
    rivalHand: deck.splice(0, 5),
    vaults: VAULT_DEFS.map((def) => ({ ...def, player: 0, rival: 0, playerCards: [], rivalCards: [] })),
    coins: 0, rivalCoins: 0, life: 20, debt: 0,
    debtLimit: AUDITORS[auditorIndex].debtLimit,
    history: [], log: [`Round 1 — ${AUDITORS[auditorIndex].name} opens the ledger.`],
    lastReveal: null, collections: 0,
  };
  state.commit = auditorCommit(state);
  return state;
}

const draw = (state, hand) => { if (state.deck.length) hand.push(state.deck.pop()); };

// Preview the exact maths of a move before committing (the HINT panel).
export function previewMove(state, handIndex, lane, flipped) {
  const card = state.playerHand[handIndex];
  const vault = state.vaults[lane];
  const commit = state.commit;
  let power = flipped ? card.flipPower : card.power;
  const bonuses = [];
  const mine = vault.playerCards;
  if (mine.length && mine[mine.length - 1].suit === card.suit && !flipped) {
    power += 2; bonuses.push("CHAIN +2 (same suit as your last card here)");
  }
  if (mine.some((c) => c.power === card.power) && !flipped) {
    power += 3; bonuses.push("SYNC +3 (matches a power already in this vault)");
  }
  let counter = 0;
  if (commit.lane === lane && beatsSuit(card.suit, commit.card.suit)) {
    counter = 2; bonuses.push(`COUNTER +2 (${suitById(card.suit).name} beats ${suitById(commit.card.suit).name})`);
  }
  if (commit.lane === lane && beatsSuit(commit.card.suit, card.suit)) {
    bonuses.push(`countered: Auditor +2 (${suitById(commit.card.suit).name} beats ${suitById(card.suit).name})`);
  }
  const rivalGain = commit.lane === lane
    ? commit.power + (beatsSuit(commit.card.suit, card.suit) ? 2 : 0) : 0;
  const debtAfter = Math.max(0, state.debt + (flipped ? -card.flipPays : card.debt));
  return {
    card, power: power + counter, counter, bonuses, debtAfter,
    playerTotal: vault.player + power + counter,
    rivalTotalHere: vault.rival + rivalGain,
    rivalGain, collections: debtAfter > state.debtLimit,
    verdict: vault.player + power + counter > vault.rival + rivalGain
      ? `you would lead ${vault.name}` : `Auditor still leads ${vault.name}`,
  };
}

// Play one full round: your card, then the Auditor's committed card is revealed.
export function playRound(state, handIndex, lane, flipped) {
  if (state.phase !== "play") return state;
  const preview = previewMove(state, handIndex, lane, flipped);
  const card = state.playerHand.splice(handIndex, 1)[0];
  const commit = state.commit;
  const rivalCard = state.rivalHand.splice(commit.handIndex, 1)[0];
  const vault = state.vaults[lane];
  const rivalVault = state.vaults[commit.lane];

  vault.player += preview.power;
  vault.playerCards.push({ ...card, flipped, scored: preview.power });
  const rivalScored = commit.power +
    (commit.lane === lane && beatsSuit(rivalCard.suit, card.suit) ? 2 : 0);
  rivalVault.rival += rivalScored;
  rivalVault.rivalCards.push({ ...rivalCard, scored: rivalScored });

  state.debt = preview.debtAfter;
  state.history.push({ suit: card.suit, lane, flipped, power: preview.power });
  state.discard.push(card, rivalCard);
  state.lastReveal = {
    round: state.round, card, flipped, lane, scored: preview.power,
    rivalCard, rivalLane: commit.lane, rivalScored, bonuses: preview.bonuses,
  };
  state.log.unshift(
    `R${state.round}: you ${card.name} ${preview.power} → ${vault.name}` +
    `${flipped ? " (flipped, debt paid)" : ""}; Auditor ${rivalCard.name} ${rivalScored} → ${rivalVault.name}.`);

  // Collections: debt over the limit is taken out of your life.
  if (state.debt > state.debtLimit) {
    state.life -= 4; state.debt -= 6; state.collections++;
    state.log.unshift(`COLLECTIONS: debt over ${state.debtLimit} — life −4, debt −6.`);
  }
  draw(state, state.playerHand);
  draw(state, state.rivalHand);

  if (state.life <= 0) return finishMatch(state, "lost", "Collections took the last of your life.");
  if (state.round >= ROUNDS) return settleVaults(state);
  state.round++;
  state.commit = auditorCommit(state);
  return state;
}

function settleVaults(state) {
  let won = 0;
  state.vaults.forEach((vault, i) => {
    vault.winner = vault.player > vault.rival ? "player" : "rival"; // ties: Auditor keeps it
    if (vault.winner === "player") {
      won++; state.coins += vault.prize;
      if (i === 1) state.life = Math.min(24, state.life + 4);
      if (i === 2) state.debt = Math.max(0, state.debt - 5);
    } else state.rivalCoins += vault.prize;
    state.log.unshift(`${vault.name}: ${vault.player}–${vault.rival} → ${vault.winner === "player" ? "YOU" : "AUDITOR"} (${vault.prizeLabel}).`);
  });
  // Margin bonus: winning big pays, so running up one vault is a real line.
  const margin = state.vaults.reduce((sum, v) => sum + Math.max(0, v.player - v.rival), 0);
  state.marginBonus = Math.floor(margin / 6);
  state.coins += state.marginBonus;
  if (state.marginBonus) state.log.unshift(`Margin bonus +${state.marginBonus} coins (total winning margin ${margin}).`);
  const victory = won >= 2 && state.coins > state.rivalCoins;
  if (victory && state.auditorIndex >= AUDITORS.length - 1)
    return finishMatch(state, "champion", "All three auditors beaten. The ledger is yours.");
  return finishMatch(state, victory ? "won" : "lost",
    victory ? `You took ${won} of 3 vaults, ${state.coins}–${state.rivalCoins} coins.`
            : `Auditor took the vaults ${3 - won}–${won}, coins ${state.rivalCoins}–${state.coins}.`);
}

function finishMatch(state, phase, reason) {
  state.phase = phase;
  state.endReason = reason;
  state.log.unshift(reason);
  return state;
}

export const vaultsWon = (state) =>
  state.vaults.filter((v) => v.player > v.rival).length;
