// Ember Ledger v2 — deck definitions and hand-drawn SVG card art.
// Every card is two-sided: the bold face borrows power on debt, the flip
// face is weaker and pays the ledger down. Art is inline SVG scenes, one
// small illustration per named card, never a bare suit glyph.
'use strict';

const SUITS = {
  ember: { name: 'EMBER', shape: '▲', ink: '#b83a12', glow: '#ff8a3c', wash: '#ffe3c2', beats: 'root' },
  tide:  { name: 'TIDE',  shape: '●', ink: '#0d5f8a', glow: '#35b6e8', wash: '#d3f0ff', beats: 'ember' },
  root:  { name: 'ROOT',  shape: '◆', ink: '#1d7a3a', glow: '#57c96b', wash: '#dcf6d8', beats: 'tide' },
};

const VAULTS = [
  { id: 'ash',  key: 'Q', name: 'ASH VAULT',  prize: '6 coins',        note: 'the loud money',      tint: '#ff8a3c' },
  { id: 'tide', key: 'W', name: 'TIDE VAULT', prize: '5 coins + heal 4', note: 'mercy, priced',     tint: '#35b6e8' },
  { id: 'root', key: 'E', name: 'ROOT VAULT', prize: '5 coins, debt −5', note: 'forgiveness, itemised', tint: '#57c96b' },
];

// name, suit, bold power, debt taken, flip power, debt repaid, art scene
const CARD_FACES = [
  ['Forge',      'ember', 4, 2, 1, 3, 'anvil'],
  ['Cinderfox',  'ember', 6, 3, 2, 3, 'fox'],
  ['Kilnheart',  'ember', 8, 5, 3, 4, 'kiln'],
  ['Sparkpage',  'ember', 3, 1, 1, 2, 'page'],
  ['Emberwife',  'ember', 5, 2, 2, 4, 'lantern'],
  ['Ashfall',    'ember', 7, 4, 2, 5, 'ashfall'],
  ['Coalmouse',  'ember', 2, 1, 1, 2, 'mouse'],
  ['Furnacecat', 'ember', 9, 5, 3, 4, 'cat'],
  ['Harbour',    'tide',  4, 2, 1, 3, 'harbour'],
  ['Maelstrom',  'tide',  7, 4, 3, 4, 'maelstrom'],
  ['Deluge',     'tide',  9, 5, 3, 4, 'deluge'],
  ['Tidewife',   'tide',  5, 2, 2, 4, 'shell'],
  ['Eelmarket',  'tide',  6, 3, 2, 3, 'eel'],
  ['Rainledger', 'tide',  3, 1, 1, 2, 'rain'],
  ['Fogbell',    'tide',  8, 4, 2, 5, 'bell'],
  ['Pondling',   'tide',  2, 1, 1, 2, 'pond'],
  ['Bramble',    'root',  3, 1, 1, 3, 'bramble'],
  ['Sprout',     'root',  2, 1, 1, 2, 'sprout'],
  ['Rootmother', 'root',  8, 4, 3, 5, 'mother'],
  ['Thicket',    'root',  6, 3, 2, 3, 'thicket'],
  ['Mossbank',   'root',  5, 2, 2, 4, 'moss'],
  ['Acornvault', 'root',  7, 4, 2, 4, 'acorn'],
  ['Ferncourt',  'root',  4, 2, 1, 3, 'fern'],
  ['Stumpking',  'root',  9, 5, 3, 4, 'stump'],
];

function buildDeck(seed) {
  const rng = mulberry32(seed);
  const deck = CARD_FACES.map((f, i) => ({
    id: i, name: f[0], suit: f[1], power: f[2], debt: f[3],
    flipPower: f[4], flipRepay: f[5], art: f[6],
  }));
  // A second, weaker printing of the cheap cards keeps hands playable.
  CARD_FACES.filter(f => f[2] <= 4).forEach((f, i) => deck.push({
    id: 100 + i, name: f[0], suit: f[1], power: f[2], debt: f[3],
    flipPower: f[4], flipRepay: f[5], art: f[6],
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- SVG scene painter -------------------------------------------------
// Small flat illustrations: sky wash, a ground line, one bold subject.
function sceneArt(card) {
  const s = SUITS[card.suit];
  const P = {
    anvil:   '<path d="M18 52h64l-14 10H62v10h10v8H28v-8h10V62h-6z" fill="#4a3226"/><path d="M50 14l4 12 12-4-9 9 9 9-12-4-4 12-4-12-12 4 9-9-9-9 12 4z" fill="#ffb03a"/>',
    fox:     '<path d="M28 18l14 12h16l14-12-4 26q-4 22-18 30Q36 66 32 44z" fill="#e86a24"/><path d="M38 52q12 10 24 0l-6 16H44z" fill="#fff3e2"/><circle cx="42" cy="42" r="3.4" fill="#33241a"/><circle cx="58" cy="42" r="3.4" fill="#33241a"/><path d="M46 58h8l-4 6z" fill="#33241a"/>',
    kiln:    '<path d="M26 82V44q0-24 24-24t24 24v38z" fill="#a8542e"/><path d="M38 82V58q0-12 12-12t12 12v24z" fill="#3a2115"/><path d="M50 34q8 10 0 18q-8-8 0-18z" fill="#ffb03a"/><path d="M50 46q4 5 0 9q-4-4 0-9z" fill="#ffe08a"/>',
    page:    '<rect x="30" y="14" width="40" height="56" rx="4" fill="#fff8ea" stroke="#c9a86a" stroke-width="3"/><path d="M38 30h24M38 40h24M38 50h16" stroke="#8a6a3c" stroke-width="3.4" stroke-linecap="round"/><path d="M66 58q8 8 2 16q-8-6-2-16z" fill="#ff8a3c"/>',
    lantern: '<rect x="38" y="24" width="24" height="40" rx="8" fill="#5a3a20"/><rect x="43" y="30" width="14" height="28" rx="5" fill="#ffd98a"/><path d="M50 38q5 7 0 13q-5-6 0-13z" fill="#ff8a3c"/><path d="M42 24q8-10 16 0" fill="none" stroke="#5a3a20" stroke-width="3.4"/>',
    ashfall: '<path d="M20 78l30-52 30 52z" fill="#6b4a38"/><path d="M38 44l12-18 12 18-7-4-5 6-5-6z" fill="#f4ead8"/><circle cx="30" cy="30" r="3" fill="#9a8a7a"/><circle cx="70" cy="22" r="3.6" fill="#9a8a7a"/><circle cx="60" cy="40" r="2.6" fill="#c4b4a2"/>',
    mouse:   '<ellipse cx="50" cy="58" rx="24" ry="17" fill="#7a6a5e"/><circle cx="34" cy="42" r="9" fill="#7a6a5e"/><circle cx="34" cy="42" r="4.6" fill="#e8b4a0"/><circle cx="30" cy="56" r="3" fill="#241a12"/><path d="M74 64q16 2 12-12" fill="none" stroke="#c98a7a" stroke-width="3.4" stroke-linecap="round"/><path d="M52 44q4-8 10-4q-2 8-10 4z" fill="#ffb03a"/>',
    cat:     '<path d="M30 30l10 8h20l10-8-2 24q-2 20-18 26Q34 74 32 54z" fill="#3c2c22"/><circle cx="42" cy="52" r="3.6" fill="#ffb03a"/><circle cx="58" cy="52" r="3.6" fill="#ffb03a"/><path d="M40 68q10 6 20 0" fill="none" stroke="#ffb03a" stroke-width="3" stroke-linecap="round"/><path d="M50 22q5 7 0 12q-5-5 0-12z" fill="#ff8a3c"/>',
    harbour: '<path d="M22 62h56l-8 14H32z" fill="#7a4a26"/><rect x="47" y="24" width="4" height="38" fill="#4a3226"/><path d="M51 26l20 26H51z" fill="#fff3e2"/><path d="M47 32L32 52h15z" fill="#bfe6f7"/><path d="M14 84q9-7 18 0t18 0 18 0 18 0" fill="none" stroke="#35b6e8" stroke-width="4" stroke-linecap="round"/>',
    maelstrom:'<path d="M50 16a34 34 0 1 1-24 58" fill="none" stroke="#0d7ab0" stroke-width="8" stroke-linecap="round"/><path d="M50 32a18 18 0 1 1-13 31" fill="none" stroke="#35b6e8" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="#083d59"/>',
    deluge:  '<ellipse cx="42" cy="30" rx="20" ry="12" fill="#5b7d94"/><ellipse cx="62" cy="26" rx="16" ry="11" fill="#7598ad"/><path d="M30 48l-5 14M46 50l-5 14M62 48l-5 14M76 44l-5 14" stroke="#35b6e8" stroke-width="4.4" stroke-linecap="round"/><path d="M16 84q10-7 20 0t20 0 20 0" fill="none" stroke="#0d7ab0" stroke-width="4" stroke-linecap="round"/>',
    shell:   '<path d="M50 84L22 44q4-24 28-24t28 24z" fill="#f2c9a4"/><path d="M50 84L36 26M50 84V20M50 84l14-58" stroke="#d99a68" stroke-width="3.4"/><circle cx="50" cy="58" r="7" fill="#fff6ea" stroke="#d9c2a8" stroke-width="2.4"/>',
    eel:     '<path d="M18 66q18-30 36-14t28-22" fill="none" stroke="#2e8a6e" stroke-width="11" stroke-linecap="round"/><circle cx="80" cy="30" r="8" fill="#2e8a6e"/><circle cx="82" cy="28" r="2.6" fill="#fff"/><path d="M30 40q6-8 14-6M52 62q8-6 14-2" stroke="#57c9a8" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
    rain:    '<rect x="30" y="36" width="40" height="46" rx="4" fill="#fff8ea" stroke="#7aa8c4" stroke-width="3"/><path d="M38 50h24M38 60h24M38 70h14" stroke="#4a7a9c" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="50" cy="22" rx="18" ry="9" fill="#7598ad"/><path d="M38 30l-3 8M54 30l-3 8" stroke="#35b6e8" stroke-width="3.4" stroke-linecap="round"/>',
    bell:    '<path d="M50 18q20 4 20 30l6 16H24l6-16q0-26 20-30z" fill="#c9a13c"/><circle cx="50" cy="74" r="7" fill="#8a6a1e"/><path d="M14 40q-6 14 2 26M86 40q6 14-2 26" fill="none" stroke="#bcd9e8" stroke-width="4" stroke-linecap="round"/>',
    pond:    '<ellipse cx="50" cy="66" rx="34" ry="14" fill="#7fd0ee"/><path d="M34 62q4-16 16-18-2 14-16 18z" fill="#57c96b"/><circle cx="64" cy="56" r="8" fill="#f6a8c9"/><circle cx="64" cy="56" r="3.4" fill="#ffd98a"/><circle cx="40" cy="70" r="2.6" fill="#dff4ff"/><circle cx="58" cy="74" r="2" fill="#dff4ff"/>',
    bramble: '<path d="M20 84q10-34 30-40t30 8" fill="none" stroke="#2e6e3e" stroke-width="6" stroke-linecap="round"/><path d="M34 56l-8-8M52 46l-4-12M68 52l8-8" stroke="#2e6e3e" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="70" r="7" fill="#5a2e6e"/><circle cx="48" cy="62" r="7" fill="#7a3e8e"/><circle cx="66" cy="66" r="7" fill="#5a2e6e"/>',
    sprout:  '<path d="M50 84V52" stroke="#2e8a4a" stroke-width="5" stroke-linecap="round"/><path d="M50 54q-22 2-26-20 20-2 26 20z" fill="#57c96b"/><path d="M50 48q2-22 24-24 0 20-24 24z" fill="#3fae57"/><path d="M28 84h44" stroke="#7a5a36" stroke-width="5" stroke-linecap="round"/>',
    mother:  '<path d="M50 84V46" stroke="#5a4026" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="34" r="24" fill="#2e8a4a"/><circle cx="32" cy="46" r="15" fill="#3fae57"/><circle cx="68" cy="46" r="15" fill="#3fae57"/><circle cx="42" cy="30" r="3.4" fill="#ffb03a"/><circle cx="60" cy="40" r="3.4" fill="#ffb03a"/><circle cx="50" cy="50" r="3.4" fill="#ffd98a"/>',
    thicket: '<path d="M28 84V40M50 84V30M72 84V44" stroke="#4a6e3a" stroke-width="6" stroke-linecap="round"/><circle cx="28" cy="34" r="15" fill="#2e7a44"/><circle cx="50" cy="26" r="17" fill="#3fae57"/><circle cx="72" cy="38" r="14" fill="#2e7a44"/>',
    moss:    '<path d="M18 78q6-26 32-26t32 26z" fill="#6e8a4a"/><circle cx="38" cy="58" r="10" fill="#57a857"/><circle cx="60" cy="54" r="12" fill="#3fae57"/><circle cx="50" cy="44" r="3" fill="#ffd98a"/><circle cx="34" cy="66" r="2.4" fill="#dcf6d8"/>',
    acorn:   '<path d="M34 44q0 30 16 40 16-10 16-40z" fill="#c98a4a"/><path d="M28 44q22-16 44 0-4 10-22 10T28 44z" fill="#7a4a26"/><path d="M50 30q2-10 12-12" fill="none" stroke="#5a4026" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="62" r="3" fill="#ffd98a"/>',
    fern:    '<path d="M50 86V24" stroke="#2e7a44" stroke-width="4.4" stroke-linecap="round"/><path d="M50 36q-18-4-24-18M50 36q18-4 24-18M50 54q-20-4-27-20M50 54q20-4 27-20M50 72q-20-4-26-18M50 72q20-4 26-18" fill="none" stroke="#3fae57" stroke-width="4" stroke-linecap="round"/>',
    stump:   '<path d="M30 84V48h40v36z" fill="#8a6238"/><ellipse cx="50" cy="48" rx="20" ry="8" fill="#d9b47e"/><ellipse cx="50" cy="48" rx="11" ry="4.4" fill="none" stroke="#b48a52" stroke-width="2.6"/><path d="M38 36l6-14 6 10 6-12 6 16z" fill="#ffd98a"/><circle cx="44" cy="66" r="2.8" fill="#3a2a18"/><circle cx="58" cy="66" r="2.8" fill="#3a2a18"/>',
  };
  return `<svg viewBox="0 0 100 96" class="card-art" aria-hidden="true">
    <rect width="100" height="96" fill="${s.wash}"/>
    <circle cx="82" cy="16" r="9" fill="#ffffff" opacity=".55"/>
    <path d="M0 84q25-8 50 0t50 0v12H0z" fill="${s.glow}" opacity=".35"/>
    ${P[card.art] || P.sprout}</svg>`;
}

// The Auditor's portrait: top hat, monocle, ledger grin. One per auditor,
// recoloured by rank so the ladder reads at a glance.
function auditorPortrait(rank) {
  const coats = ['#7a4a8e', '#2e6e8e', '#8e2e2e'];
  const hats = ['#4a2e5e', '#1e4a5e', '#5e1e1e'];
  return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true">
    <rect width="100" height="100" fill="#2b1d3a"/>
    <circle cx="50" cy="46" r="34" fill="#f2c9a4"/>
    <path d="M16 100q6-26 34-26t34 26z" fill="${coats[rank]}"/>
    <path d="M42 78l8 10 8-10-8-4z" fill="#ffd98a"/>
    <rect x="30" y="6" width="40" height="30" rx="4" fill="${hats[rank]}"/>
    <rect x="22" y="33" width="56" height="7" rx="3.5" fill="${hats[rank]}"/>
    <rect x="30" y="27" width="40" height="7" fill="#ffb03a"/>
    <circle cx="38" cy="52" r="3.6" fill="#241a12"/>
    <circle cx="63" cy="52" r="10" fill="none" stroke="#ffd98a" stroke-width="3"/>
    <circle cx="63" cy="52" r="3" fill="#241a12"/>
    <path d="M73 60q4 14-4 24" fill="none" stroke="#ffd98a" stroke-width="2.4"/>
    <path d="M38 70q12 8 24-2" fill="none" stroke="#8a4a3a" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M30 44q8-5 15-1M56 42q8-4 14 1" fill="none" stroke="#5a4026" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`;
}

function playerPortrait() {
  return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true">
    <rect width="100" height="100" fill="#173a2e"/>
    <circle cx="50" cy="46" r="33" fill="#e8a878"/>
    <path d="M17 100q7-25 33-25t33 25z" fill="#1d7a5e"/>
    <path d="M20 40q4-26 30-26t30 26q-14-12-30-12t-30 12z" fill="#33241a"/>
    <circle cx="39" cy="52" r="3.4" fill="#241a12"/>
    <circle cx="61" cy="52" r="3.4" fill="#241a12"/>
    <path d="M40 68q10 7 20 0" fill="none" stroke="#7a3a26" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="30" cy="62" r="5" fill="#e88a6a" opacity=".6"/>
    <circle cx="70" cy="62" r="5" fill="#e88a6a" opacity=".6"/>
  </svg>`;
}
