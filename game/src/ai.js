// Grandma Kraken, the opponent. She is readable on purpose: her mood line
// announces what she cares about this round, and she really plays that way —
// so you can bait her, starve her favourite lane, or out-spend her elsewhere.
// She never peeks at your hand. She sees the table, like you do.

import { canPlay, lanePower, playCard } from "./engine.js";

export const MOODS = [
  { id: "greedy",  line: "“All three lanes. Grandma is hungry.”",        lanes: [0, 1, 2] },
  { id: "kelp",    line: "“The Kelp Lane is MY garden, dear.”",          lanes: [2, 0, 1] },
  { id: "revenge", line: "“Whoever is winning… Grandma visits them.”",   lanes: [0, 1, 2] },
];

export function moodForRound(state) {
  return MOODS[state.round % MOODS.length];
}

// How much Grandma wants a lane right now: close lanes she can flip are
// delicious, lanes already won are boring, hopeless lanes are abandoned.
export function laneAppetite(state, laneIndex, mood) {
  const mine = lanePower(state, "foe", laneIndex);
  const theirs = lanePower(state, "you", laneIndex);
  const gap = theirs - mine;
  let score = 10 - Math.abs(gap);
  if (gap < 0) score -= 6;            // already hers
  if (gap > 9) score -= 12;           // lost cause, save the rice
  if (mood.id === "kelp" && laneIndex === 2) score += 7;
  if (mood.id === "revenge" && theirs > 0) score += 4;
  return score;
}

export function grandmaTakesHerTurn(state) {
  const mood = moodForRound(state);
  const moves = [];
  let guard = 12;
  while (guard-- > 0) {
    let best = null;
    for (const card of state.foe.hand) {
      for (let lane = 0; lane < 3; lane++) {
        if (!canPlay(state, "foe", card, lane)) continue;
        const homeBonus = card.tide === ["wave", "ember", "kelp"][lane] ? 2 : 0;
        const value = laneAppetite(state, lane, mood) + (card.power + homeBonus) * 1.4 - card.cost * 1.1
          + (card.trick === "splash" ? 2 : 0) + (card.trick === "draw" ? 1 : 0);
        if (!best || value > best.value) best = { card, lane, value };
      }
    }
    if (!best || best.value < 2) break;
    if (!playCard(state, "foe", best.card.uid, best.lane)) break;
    moves.push(best);
  }
  return moves;
}
