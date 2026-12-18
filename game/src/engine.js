// Tidefeast rules, with no DOM in sight.
// Three rounds. Each round both cooks get rice (6, then 7, then 8) and play
// cards face up into three tide lanes. A card in its own tide's lane gets +2;
// a tide that beats the lane's tide gets +1, so every lane is a small puzzle:
// go home for the bonus, or invade to spoil the other cook's plan. Winning a
// lane earns a pearl. Most pearls after three rounds eats the moon's rice;
// total power breaks a tie.

import { TIDES, buildDeck, seededRng } from "./cards.js";

export const LANES = [
  { tide: "wave",  name: "Wave Lane" },
  { tide: "ember", name: "Ember Lane" },
  { tide: "kelp",  name: "Kelp Lane" },
];
export const RICE_BY_ROUND = [6, 7, 8];

export function newMatch(seed = Date.now()) {
  const rng = seededRng(seed);
  const state = {
    rng, round: 0, phase: "play",
    you: makeCook(rng), foe: makeCook(rng),
    lanes: LANES.map(() => ({ you: [], foe: [] })),
    log: [], lastRound: null, winner: null,
  };
  startRound(state);
  return state;
}

function makeCook(rng) {
  const deck = buildDeck(rng);
  return { deck, hand: deck.splice(0, 6), rice: 0, pearls: 0, power: 0, playedThisRound: 0 };
}

export function startRound(state) {
  state.lanes = LANES.map(() => ({ you: [], foe: [] }));
  for (const cook of [state.you, state.foe]) {
    cook.rice = RICE_BY_ROUND[state.round];
    cook.playedThisRound = 0;
    while (cook.hand.length < 6 && cook.deck.length) cook.hand.push(cook.deck.pop());
  }
  state.phase = "play";
}

export function canPlay(state, side, card, laneIndex) {
  return state.phase === "play" && card.cost <= state[side].rice &&
    state.lanes[laneIndex][side].length < 4;
}

export function playCard(state, side, uid, laneIndex) {
  const cook = state[side];
  const at = cook.hand.findIndex((c) => c.uid === uid);
  if (at < 0) return false;
  const card = cook.hand[at];
  if (!canPlay(state, side, card, laneIndex)) return false;
  cook.hand.splice(at, 1);
  cook.rice -= card.cost;
  cook.playedThisRound++;
  state.lanes[laneIndex][side].push(card);
  if (card.trick === "draw" && cook.deck.length) cook.hand.push(cook.deck.pop());
  state.log.push(`${side === "you" ? "You" : "Grandma"} played ${card.name}`);
  return true;
}

// One card's real power where it stands: lane bonus, tide triangle, tricks,
// and the other cook's splashes (anchors shrug those off).
export function cardPower(state, side, laneIndex, card) {
  const lane = state.lanes[laneIndex];
  const laneTide = LANES[laneIndex].tide;
  let power = card.power;
  if (card.tide === laneTide) power += 2;
  else if (TIDES[card.tide].beats === laneTide) power += 1;
  if (card.trick === "feast") power += state[side].playedThisRound;
  if (card.trick === "moon" && state[side].pearls < state[other(side)].pearls) power += 4;
  if (card.trick === "echo") {
    const friends = lane[side].filter((c) => c !== card);
    if (friends.length) power = Math.max(power, Math.max(...friends.map((c) => c.power)) + 2);
  }
  return power;
}

export function lanePower(state, side, laneIndex) {
  const lane = state.lanes[laneIndex];
  let total = lane[side].reduce((sum, c) => sum + cardPower(state, side, laneIndex, c), 0);
  const splashes = lane[other(side)].filter((c) => c.trick === "splash").length;
  const anchored = lane[side].length > 0 && lane[side].every((c) => c.trick === "anchor");
  if (!anchored) total -= 2 * splashes;
  return Math.max(0, total);
}

export function other(side) { return side === "you" ? "foe" : "you"; }

export function resolveRound(state) {
  const results = state.lanes.map((lane, i) => {
    const you = lanePower(state, "you", i);
    const foe = lanePower(state, "foe", i);
    state.you.power += you; state.foe.power += foe;
    const winner = you > foe ? "you" : foe > you ? "foe" : null;
    if (winner) state[winner].pearls++;
    return { lane: i, you, foe, winner };
  });
  state.lastRound = results;
  state.phase = state.round >= 2 ? "end" : "reveal";
  if (state.phase === "end") {
    state.winner = state.you.pearls !== state.foe.pearls
      ? (state.you.pearls > state.foe.pearls ? "you" : "foe")
      : (state.you.power >= state.foe.power ? "you" : "foe");
  }
  return results;
}

export function nextRound(state) {
  state.round++;
  startRound(state);
}
