// The three tides and every card in Tidefeast. A card is cheap to read at a
// glance: one big power number, a rice cost, a coloured tide shape, and at
// most one short trick. Wave is a blue crest, Ember an orange flame, Kelp a
// green frond — colour and shape both say the suit, never the word alone.

export const TIDES = {
  wave:  { name: "Wave",  shape: "🌊", colour: "#2f9df4", deep: "#0b4f8a", beats: "ember" },
  ember: { name: "Ember", shape: "🔥", colour: "#ff7a2f", deep: "#8a2f0b", beats: "kelp" },
  kelp:  { name: "Kelp",  shape: "🌿", colour: "#2fbf71", deep: "#0b6b3a", beats: "wave" },
};

// trick: null | draw | splash | feast | echo | anchor | moon
export const CARD_LIBRARY = [
  { id: "sprat",    name: "Bold Sprat",       tide: "wave",  cost: 1, power: 2, art: "🐟", trick: null,     text: "Small. Certain." },
  { id: "gull",     name: "Rice Gull",        tide: "wave",  cost: 1, power: 1, art: "🕊️", trick: "draw",   text: "Draw a card." },
  { id: "crest",    name: "Ninth Crest",      tide: "wave",  cost: 2, power: 4, art: "🌊", trick: null,     text: "The one sailors count to." },
  { id: "splash",   name: "Tail Splash",      tide: "wave",  cost: 2, power: 3, art: "💦", trick: "splash", text: "−2 to the foe here." },
  { id: "jelly",    name: "Lantern Jelly",    tide: "wave",  cost: 3, power: 5, art: "🪼", trick: "draw",   text: "Draw a card." },
  { id: "whale",    name: "THE WHALE",        tide: "wave",  cost: 4, power: 8, art: "🐋", trick: "feast",  text: "+1 per card you played." },
  { id: "ember1",   name: "Stove Imp",        tide: "ember", cost: 1, power: 2, art: "👺", trick: null,     text: "Tastes everything twice." },
  { id: "pepper",   name: "Pepper Crab",      tide: "ember", cost: 2, power: 3, art: "🦀", trick: "splash", text: "−2 to the foe here." },
  { id: "wok",      name: "Singing Wok",      tide: "ember", cost: 2, power: 4, art: "🍳", trick: null,     text: "Hums in sizzles." },
  { id: "dragon",   name: "Soup Dragon",      tide: "ember", cost: 3, power: 6, art: "🐲", trick: null,     text: "Broth, but make it weather." },
  { id: "feast2",   name: "Second Helping",   tide: "ember", cost: 3, power: 4, art: "🍚", trick: "feast",  text: "+1 per card you played." },
  { id: "volcano",  name: "Polite Volcano",   tide: "ember", cost: 4, power: 9, art: "🌋", trick: null,     text: "Excuse me. Erupting." },
  { id: "snail",    name: "Armoured Snail",   tide: "kelp",  cost: 1, power: 3, art: "🐌", trick: "anchor", text: "Cannot be splashed." },
  { id: "turtle",   name: "Old Turtle",       tide: "kelp",  cost: 2, power: 4, art: "🐢", trick: "anchor", text: "Cannot be splashed." },
  { id: "forest",   name: "Kelp Forest",      tide: "kelp",  cost: 2, power: 3, art: "🌿", trick: "draw",   text: "Draw a card." },
  { id: "octopus",  name: "Eight-Chef Octopus", tide: "kelp", cost: 3, power: 5, art: "🐙", trick: "echo",  text: "Copies your best card here." },
  { id: "pearl",    name: "Moon Pearl",       tide: "kelp",  cost: 3, power: 4, art: "🦪", trick: "moon",   text: "+4 if you are losing." },
  { id: "kraken",   name: "Grandma Kraken",   tide: "kelp",  cost: 4, power: 8, art: "🦑", trick: "splash", text: "−2 to the foe here." },
];

export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_LIBRARY) {
    deck.push({ ...card, uid: card.id + "-a" });
    if (card.cost <= 2) deck.push({ ...card, uid: card.id + "-b" });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
