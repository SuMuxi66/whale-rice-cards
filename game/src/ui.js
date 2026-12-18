// Tidefeast on screen: title, the table, the reveal, and the feast at the
// end. Cards are DOM so they can slide, lift and snap; the sea behind them is
// pure CSS. Mouse plays everything; 1-6 picks a card, Q/W/E drops it in a
// lane, Enter ends the round.

import { TIDES, CARD_LIBRARY } from "./cards.js";
import { LANES, newMatch, playCard, lanePower, cardPower, resolveRound, nextRound } from "./engine.js";
import { moodForRound, grandmaTakesHerTurn } from "./ai.js";
import { soundCardSlap, soundBubble, soundPearl, soundGrandmaHum, soundFeast } from "./sound.js";

const screen = document.getElementById("screen");
const params = new URLSearchParams(location.search);
let state = null;
let selected = null;
let view = "title";

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pearls = (n) => "●".repeat(n) + "○".repeat(Math.max(0, 9 - n));

function cardHtml(card, opts = {}) {
  const tide = TIDES[card.tide];
  const shown = opts.power ?? card.power;
  const boosted = shown !== card.power ? " boosted" : "";
  return `<article class="card ${card.tide}${opts.selected ? " selected" : ""}${opts.dim ? " dim" : ""}${opts.small ? " small" : ""}"
      style="--tide:${tide.colour};--deep:${tide.deep}" data-uid="${card.uid}" title="${esc(card.name)} — ${esc(card.text)}">
    <header><span class="cost">🍚${card.cost}</span><span class="shape">${tide.shape}</span></header>
    <div class="art">${card.art}</div>
    <h3>${esc(card.name)}</h3>
    <p>${esc(card.text)}</p>
    <footer><span class="tide-name">${tide.name}</span><strong class="power${boosted}">${shown}</strong></footer>
  </article>`;
}

function cardBack() {
  return `<article class="card back"><div class="back-whale">🐋</div><span>TIDEFEAST</span></article>`;
}

function hud() {
  const mood = moodForRound(state);
  return `<div id="hud">
    <div class="cook foe"><span class="face">🦑</span><div><b>Grandma Kraken</b>
      <small class="mood">${mood.line}</small></div>
      <span class="pearl-count">🦪 ${state.foe.pearls}</span></div>
    <div id="round-badge">ROUND<b>${state.round + 1} / 3</b><small>win lanes · earn pearls</small></div>
    <div class="cook you"><span class="pearl-count">🦪 ${state.you.pearls}</span>
      <div class="right"><b>You, the Whale</b><small>🍚 ${state.you.rice} rice left · deck ${state.you.deck.length}</small></div>
      <span class="face">🐋</span></div>
  </div>`;
}

function laneHtml(i) {
  const lane = state.lanes[i];
  const tide = TIDES[LANES[i].tide];
  const you = lanePower(state, "you", i), foe = lanePower(state, "foe", i);
  const result = state.lastRound && state.phase !== "play" ? state.lastRound[i] : null;
  const crown = (side) => result && result.winner === side ? `<span class="crown">🦪 PEARL</span>` : "";
  const row = (side) => lane[side].length
    ? lane[side].map((c) => cardHtml(c, { small: true, power: cardPower(state, side, i, c) })).join("")
    : `<div class="empty-slot">drop a card</div>`;
  return `<section class="lane ${LANES[i].tide}" data-lane="${i}" style="--tide:${tide.colour};--deep:${tide.deep}">
    <div class="lane-cards foe-row">${row("foe")}</div>
    <div class="lane-banner"><span class="score foe-score">${foe}</span>
      <div><b>${tide.shape} ${LANES[i].name}</b><small>${tide.name} cards +2 here</small></div>
      <span class="score you-score">${you}</span></div>
    <div class="crowns">${crown("foe")}${crown("you")}</div>
    <div class="lane-cards you-row">${row("you")}</div>
  </section>`;
}

function renderTable(message = "") {
  const foeHand = state.foe.hand.map(() => cardBack()).join("");
  const hand = state.you.hand.map((c) => cardHtml(c, {
    selected: selected === c.uid, dim: c.cost > state.you.rice || state.phase !== "play",
  })).join("");
  const action = state.phase === "play"
    ? `<button id="end" class="big-btn">Serve the round ▶</button>
       <small>${selected ? "Now click a lane (or Q / W / E)" : "Click a card, then a lane · 1–6 + Q/W/E"}</small>`
    : state.phase === "reveal"
      ? `<button id="next" class="big-btn">Next round ▶</button><small>${esc(message)}</small>`
      : "";
  screen.innerHTML = `${hud()}
    <div id="foe-hand">${foeHand}</div>
    <div id="lanes">${[0, 1, 2].map(laneHtml).join("")}</div>
    <div id="dock"><div id="hand">${hand}</div><div id="actions">${action}</div></div>`;
  wireTable();
}

function wireTable() {
  screen.querySelectorAll("#hand .card").forEach((el) => el.addEventListener("click", () => {
    soundBubble();
    selected = selected === el.dataset.uid ? null : el.dataset.uid;
    renderTable();
  }));
  screen.querySelectorAll(".lane").forEach((el) => el.addEventListener("click", () => {
    if (selected && playCard(state, "you", selected, Number(el.dataset.lane))) { selected = null; soundCardSlap(); }
    renderTable();
  }));
  document.getElementById("end")?.addEventListener("click", serveRound);
  document.getElementById("next")?.addEventListener("click", () => {
    nextRound(state); grandmaTakesHerTurn(state); renderTable();
  });
}

// Grandma always serves first, face up: her mood says what she wants, her
// cards prove it, and the whole game is deciding where to punish her.
function beginMatch() {
  state = newMatch(); view = "table"; grandmaTakesHerTurn(state); renderTable();
}

function serveRound() {
  const results = resolveRound(state);
  selected = null;
  if (state.phase === "end") { state.winner === "you" ? soundFeast() : soundGrandmaHum(); return renderEnd(); }
  const won = results.filter((r) => r.winner === "you").length;
  won >= 2 ? soundPearl() : soundGrandmaHum();
  renderTable(won >= 2 ? "Grandma blinks all eight eyes." : won === 1 ? "“One pearl, dear. How slimming.”" : "“Eat up. You look thin.”");
}

function renderTitle() {
  const heroes = ["whale", "dragon", "kraken"].map((id) => CARD_LIBRARY.find((c) => c.id === id));
  screen.innerHTML = `<div id="title">
    <div class="moon">🌕</div>
    <h1>TIDE<span>FEAST</span></h1>
    <p class="tagline">The moon cooked too much rice. A whale and Grandma Kraken
    are settling it the civilised way: <b>three lanes, three rounds, nine pearls.</b></p>
    <div class="hero-cards">${heroes.map((c, i) => `<div class="tilt t${i}">${cardHtml({ ...c, uid: c.id })}</div>`).join("")}</div>
    <div class="rules-strip">
      <span>🌊 Wave beats 🔥 Ember</span><span>🔥 Ember beats 🌿 Kelp</span><span>🌿 Kelp beats 🌊 Wave</span>
      <span>🍚 spend rice</span><span>🦪 win lanes</span><span>🦑 read Grandma's mood</span>
    </div>
    <button id="start" class="big-btn huge">🐋 Sit down and eat</button>
    <small class="keys">mouse, or 1–6 to pick · Q W E to play · Enter to serve</small>
  </div>`;
  document.getElementById("start").addEventListener("click", beginMatch);
}

function renderEnd() {
  const won = state.winner === "you";
  screen.innerHTML = `<div id="end-screen" class="${won ? "won" : "lost"}">
    <div class="end-art">${won ? "🐋🍚🌕" : "🦑🍚🐋"}</div>
    <h1>${won ? "THE WHALE FEASTS!" : "GRANDMA WINS"}</h1>
    <p class="tagline">${won
      ? "Nine pearls, one moon, zero leftovers. Grandma is already cooking seconds and pretending not to be proud."
      : "“You fought well, dear. Now sit. Eat. You are skin and bone and several tonnes of whale.”"}</p>
    <div class="final-score">
      <div><span>🐋</span><b>${state.you.pearls}</b><small>pearls · ${state.you.power} power</small></div>
      <em>—</em>
      <div><span>🦑</span><b>${state.foe.pearls}</b><small>pearls · ${state.foe.power} power</small></div>
    </div>
    <div class="pearl-row">${pearls(state.you.pearls)}</div>
    <button id="again" class="big-btn huge">${won ? "Seconds?" : "Rematch, Grandma"}</button>
  </div>`;
  document.getElementById("again").addEventListener("click", beginMatch);
}

document.addEventListener("keydown", (e) => {
  if (!state || view !== "table") return;
  const n = Number(e.key);
  if (n >= 1 && n <= state.you.hand.length) { selected = state.you.hand[n - 1].uid; renderTable(); }
  const lane = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
  if (lane !== undefined && selected && playCard(state, "you", selected, lane)) { selected = null; renderTable(); }
  if (e.key === "Enter" && state.phase === "play") serveRound();
});

// Screenshot poses: the real game, dealt from a fixed seed and played forward
// by its own rules, so a cover shot shows an actual mid-match table.
function pose(name) {
  state = newMatch(20261218);
  view = "table";
  if (name === "title") return renderTitle();
  const playGreedily = () => {
    for (const card of [...state.you.hand].sort((a, b) => b.power - a.power)) {
      const home = LANES.findIndex((l) => l.tide === card.tide);
      if (!playCard(state, "you", card.uid, home)) playCard(state, "you", card.uid, (home + 1) % 3);
    }
  };
  if (name === "table") {
    grandmaTakesHerTurn(state); playGreedily(); resolveRound(state);
    nextRound(state); grandmaTakesHerTurn(state);
    // Answer two of her lanes and leave rice in hand: a real decision, frozen.
    const hand = [...state.you.hand].sort((a, b) => b.power - a.power);
    for (const card of hand.slice(0, 2)) {
      const home = LANES.findIndex((l) => l.tide === card.tide);
      if (!playCard(state, "you", card.uid, home)) playCard(state, "you", card.uid, (home + 1) % 3);
    }
    selected = state.you.hand.find((c) => c.cost <= state.you.rice)?.uid ?? null;
    return renderTable();
  }
  while (state.phase !== "end") {
    grandmaTakesHerTurn(state);
    if (name === "win") playGreedily();
    resolveRound(state);
    if (state.phase === "reveal") nextRound(state);
  }
  renderEnd();
}

if (params.get("shot")) pose(params.get("shot"));
else renderTitle();
