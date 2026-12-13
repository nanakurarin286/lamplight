// enemies.js - the moths of the Moth Court: their health, their art, and the moves
// they telegraph. An intent is always shown before it lands, so every enemy is a
// pattern the player can plan around, not a dice roll.

const atk = (value, hits = 1) => ({ kind: 'attack', value, hits });
const guard = (value) => ({ kind: 'block', value });
const buff = (status, value) => ({ kind: 'buff', status, value });
const curse = (status, value) => ({ kind: 'debuff', status, value });

/** every enemy, by id. `moves(turn, rng)` returns the intent for this turn. */
export const ENEMIES = {
  'moth-grub': {
    name: 'Moth Grub', hp: [18, 22], art: 'grub', tier: 'normal',
    note: 'It has eaten nothing but paper for a century.',
    moves: (turn) => [atk(5), guard(6), atk(7)][turn % 3],
  },
  'cinder-moth': {
    name: 'Cinder Moth', hp: [24, 28], art: 'moth', tier: 'normal',
    note: 'Its wings leave scorch marks on the shelves.',
    moves: (turn) => [atk(8), curse('weak', 2), atk(6)][turn % 3],
  },
  skipper: {
    name: 'Ash Skipper', hp: [20, 24], art: 'skipper', tier: 'normal',
    note: 'Quick, dusty, and always first.',
    moves: (turn) => [atk(3, 2), atk(4, 2), buff('strength', 1)][turn % 3],
  },
  'wax-beetle': {
    name: 'Wax Beetle', hp: [30, 36], art: 'beetle', tier: 'normal',
    note: "It wears the candlemaker's stock as armour.",
    moves: (turn) => [guard(8), atk(12), guard(5), atk(6)][turn % 4],
  },
  'lantern-eater': {
    name: 'Lantern Eater', hp: [52, 58], art: 'eater', tier: 'elite',
    note: 'It drinks the light and calls that dinner.',
    moves: (turn) => [atk(7), buff('strength', 2), atk(16), { ...atk(7), heal: 4 }][turn % 4],
  },
  collector: {
    name: 'The Collector', hp: [46, 52], art: 'collector', tier: 'elite',
    note: 'Every moth she pins keeps its last thought.',
    moves: (turn) => [curse('vulnerable', 2), atk(9), atk(3, 3)][turn % 3],
  },
  archivist: {
    name: 'The Archivist', hp: [92, 92], art: 'archivist', tier: 'boss',
    note: 'Keeper of the Moth Court. It has read every page of you.',
    moves: (turn) => {
      const pattern = [
        atk(4, 3),
        curse('scorch', 3),
        buff('strength', 2),
        atk(18),
        guard(14),
        atk(6, 2),
      ];
      return pattern[turn % pattern.length];
    },
  },
};

/** a fresh enemy in a battle. */
export function spawnEnemy(id, rng) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]);
  return {
    uid: `e-${Math.random().toString(36).slice(2, 8)}`,
    id,
    name: def.name,
    art: def.art,
    tier: def.tier,
    hp,
    maxHp: hp,
    block: 0,
    statuses: {},
    turn: 0,
    intent: null,
    flash: 0,
    dead: false,
  };
}

/** what this enemy is about to do, filled in at the start of its turn. */
export function rollIntent(enemy, rng) {
  const def = ENEMIES[enemy.id];
  enemy.intent = def.moves(enemy.turn, rng);
  return enemy.intent;
}

/** the intent's short words, for the log and the tooltip. */
export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `Attack ${intent.value}${intent.hits > 1 ? ` x${intent.hits}` : ''}`;
    case 'block': return `Guard ${intent.value}`;
    case 'buff': return `Strengthen`;
    case 'debuff': return `Hex`;
    default: return intent.kind;
  }
}

/** the encounters a floor can draw, by room kind. */
export const ENCOUNTERS = {
  fight: [
    ['moth-grub'],
    ['moth-grub', 'moth-grub'],
    ['cinder-moth'],
    ['skipper', 'moth-grub'],
    ['wax-beetle'],
    ['cinder-moth', 'skipper'],
  ],
  elite: [
    ['lantern-eater'],
    ['collector'],
  ],
  boss: [
    ['archivist'],
  ],
};
