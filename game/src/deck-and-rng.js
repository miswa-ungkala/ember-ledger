// Ember Ledger: deterministic deck, suits and the counter wheel.
// Every card is two-sided: FACE is strong but adds DEBT, FLIP is weak but pays debt off.

export const SUITS = [
  { id: "ember", name: "EMBER", glyph: "▲", color: "#ff7a2f", beats: "root",
    names: ["Cinder", "Kindling", "Forge", "Brazier", "Wildfire", "Magma", "Sunbrand", "Pyre"] },
  { id: "tide", name: "TIDE", glyph: "●", color: "#38b6ff", beats: "ember",
    names: ["Puddle", "Ripple", "Current", "Harbour", "Undertow", "Maelstrom", "Moonpull", "Deluge"] },
  { id: "root", name: "ROOT", glyph: "◆", color: "#57d977", beats: "tide",
    names: ["Sprout", "Bramble", "Hedge", "Orchard", "Oldwood", "Thicket", "Heartwood", "Worldtree"] },
];

export const suitById = (id) => SUITS.find((s) => s.id === id);
export const counterOf = (id) => SUITS.find((s) => s.beats === id).id; // suit that beats `id`
export const beatsSuit = (a, b) => suitById(a).beats === b;

// Small seeded RNG (mulberry32): same seed, same shuffle, on every machine.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 36 cards: 3 suits x powers 2..9, plus one wild Ledger card per suit at power 10.
export function buildDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let power = 2; power <= 9; power++) {
      cards.push({
        id: `${suit.id}-${power}`,
        suit: suit.id,
        name: suit.names[power - 2],
        power,
        debt: Math.ceil(power / 2),          // face side: strong, costs debt
        flipPower: power >= 7 ? 3 : power >= 5 ? 2 : 1,
        flipPays: power >= 7 ? 4 : 3,         // flip side: weak, pays debt down
      });
    }
    cards.push({
      id: `${suit.id}-ledger`, suit: suit.id, name: "Ledger Writ",
      power: 10, debt: 6, flipPower: 4, flipPays: 5,
    });
  }
  return cards; // 39 cards
}

export function shuffledDeck(seed) {
  const rng = makeRng(seed);
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const cardLabel = (card, flipped) =>
  flipped ? `${card.name} (flip ${card.flipPower}, pays ${card.flipPays})`
          : `${card.name} ${card.power} (debt +${card.debt})`;
