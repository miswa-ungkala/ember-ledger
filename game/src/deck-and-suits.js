// EMBER LEDGER v3 — deck, suits and card art.
// Four suits chase each other around a counter wheel:
// Ember burns Thorn, Thorn drinks Tide, Tide douses Ember, Star audits all.
export const SUITS = {
  ember: { name: 'EMBER', color: '#c2410c', soft: '#ffedd5', beats: 'thorn', icon: 'flame' },
  thorn: { name: 'THORN', color: '#15803d', soft: '#dcfce7', beats: 'tide', icon: 'leaf' },
  tide: { name: 'TIDE', color: '#0369a1', soft: '#e0f2fe', beats: 'ember', icon: 'wave' },
  star: { name: 'STAR', color: '#7c3aed', soft: '#ede9fe', beats: null, icon: 'star' },
};

const NAMES = {
  ember: ['Cinder Clerk', 'Furnace Fox', 'Coal Baron', 'Spark Scribe', 'Kiln Knight', 'Ash Accountant', 'Blaze Bailiff', 'Ember Elder', 'Pyre Porter', 'Flame Auditor'],
  thorn: ['Bramble Banker', 'Hedge Witch', 'Vine Valuer', 'Thistle Thief', 'Root Registrar', 'Briar Broker', 'Moss Magistrate', 'Fern Forger', 'Thorn Treasurer', 'Grove Governor'],
  tide: ['Tide Teller', 'Harbor Herald', 'Wave Warden', 'Pearl Pawnbroker', 'Current Clerk', 'Brine Baron', 'Foam Factor', 'Lagoon Lawyer', 'Reef Registrar', 'Deluge Duke'],
  star: ['Star Stamp', 'Comet Clerk', 'Orbit Auditor', 'Nova Notary', 'Eclipse Elder', 'Meteor Magistrate', 'Zenith Zealot', 'Aurora Accountant', 'Cosmos Collector', 'Final Ledger'],
};

const ABILITIES = [
  'Counter +3', 'Chain +2', 'Pair +4', 'Vault tax +1', 'Streak keeper',
  'Reads intent', 'Ink refund 1', 'Set collector', 'Debt shaver', 'Closing bell',
];

// Deterministic seeded shuffle so screenshots and tests never drift.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildDeck(seed = 7) {
  const rand = seededRandom(seed);
  const deck = [];
  for (const suit of Object.keys(SUITS)) {
    NAMES[suit].forEach((name, i) => {
      deck.push({
        id: `${suit}-${i + 1}`,
        suit,
        name,
        value: 3 + i, // 3..12
        cost: Math.max(1, Math.round((3 + i) / 4)),
        ability: ABILITIES[i],
      });
    });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function suitIcon(suit, size = 34) {
  const c = SUITS[suit].color;
  const paths = {
    flame: `<path d="M17 2 C21 9 27 12 27 20 a10 10 0 1 1 -20 0 C7 13 12 10 14 5 c1 4 3 6 5 7 c-1-4 0-7-2-10z" fill="${c}"/><circle cx="17" cy="23" r="4" fill="#fbbf24"/>`,
    leaf: `<path d="M28 4 C14 6 6 14 6 28 C20 28 28 20 28 4z" fill="${c}"/><path d="M8 28 C13 19 19 12 27 6" stroke="#14532d" stroke-width="2.4" fill="none"/><path d="M14 22 l-5-1 M19 16 l-5-1 M23 11 l-4-1" stroke="#14532d" stroke-width="2"/>`,
    wave: `<path d="M2 13 q6-8 12 0 t12 0 t6-4 v6 q-6 8-12 0 t-12 0 t-6 4z" fill="${c}"/><path d="M2 24 q6-8 12 0 t12 0 t6-4 v5 q-6 7-12 0 t-12 0 t-6 4z" fill="#38bdf8"/>`,
    star: `<path d="M17 2 l4.4 9.6 L32 13 l-7.8 7 2.2 10.4 L17 25 l-9.4 5.4 L9.8 20 L2 13 l10.6-1.4z" fill="${c}" stroke="#4c1d95" stroke-width="1.6"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 34 34" aria-hidden="true">${paths[SUITS[suit].icon]}</svg>`;
}

// The Auditor: a stern owl-clerk with spectacles, quill and a debt stamp.
export function auditorPortrait(size = 118) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-label="The Auditor">
    <circle cx="60" cy="60" r="57" fill="#fef3c7" stroke="#92400e" stroke-width="4"/>
    <ellipse cx="60" cy="68" rx="34" ry="38" fill="#78350f"/>
    <ellipse cx="60" cy="78" rx="22" ry="27" fill="#fde68a"/>
    <path d="M30 38 l14 10 M90 38 l-14 10" stroke="#451a03" stroke-width="7" stroke-linecap="round"/>
    <circle cx="45" cy="56" r="13" fill="#fff7ed" stroke="#451a03" stroke-width="3"/>
    <circle cx="75" cy="56" r="13" fill="#fff7ed" stroke="#451a03" stroke-width="3"/>
    <circle cx="45" cy="57" r="5.5" fill="#1c1917"/><circle cx="75" cy="57" r="5.5" fill="#1c1917"/>
    <path d="M58 56 h4" stroke="#451a03" stroke-width="3"/>
    <path d="M53 70 l7 8 7-8z" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
    <path d="M38 96 q22 12 44 0" stroke="#451a03" stroke-width="4" fill="none"/>
    <rect x="78" y="86" width="30" height="17" rx="3" transform="rotate(-14 93 94)" fill="#dc2626"/>
    <text x="93" y="99" font-size="10" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-14 93 94)">DEBT</text>
    <path d="M18 92 q-8-22 6-34 q2 18 8 26z" fill="#e7e5e4" stroke="#78716c" stroke-width="2"/>
  </svg>`;
}
