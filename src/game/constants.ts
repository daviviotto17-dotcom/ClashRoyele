import { CardDef } from './types';

export const GAME_WIDTH = 400;
export const GAME_HEIGHT = 600;
export const FPS = 60;
export const TICK_RATE = 1000 / FPS;

export const MAX_ELIXIR = 10;
export const ELIXIR_RATE = 0.35; // Elixir per second

export const TOWER_STATS = {
  king: {
    maxHp: 2400,
    damage: 50,
    range: 140, // 7 tiles (approx 20px per tile)
    attackSpeed: 1, // 1 attack per second
    radius: 30,
  },
  princess: {
    maxHp: 1400,
    damage: 50,
    range: 150, // 7.5 tiles
    attackSpeed: 1.25, // 0.8 sec per attack
    radius: 20,
  }
};

export const UNIT_STATS = {
  knight: {
    maxHp: 600,
    damage: 75,
    range: 20, // Melee
    speed: 40, // pixels per second
    attackSpeed: 0.8, // 1.2 sec per attack
    radius: 10,
    targetsBuildingsOnly: false,
  },
  archer: {
    maxHp: 120,
    damage: 40,
    range: 100, // 5 tiles
    speed: 40,
    attackSpeed: 0.8,
    radius: 8,
    targetsBuildingsOnly: false,
  },
  giant: {
    maxHp: 1600,
    damage: 100,
    range: 25, // Melee
    speed: 25, // Slow
    attackSpeed: 0.6, // 1.5 sec per attack
    radius: 15,
    targetsBuildingsOnly: true,
  },
  musketeer: {
    maxHp: 340,
    damage: 100,
    range: 120, // 6 tiles
    speed: 40,
    attackSpeed: 0.9,
    radius: 10,
    targetsBuildingsOnly: false,
  },
  mini_pekka: {
    maxHp: 600,
    damage: 300,
    range: 25,
    speed: 60, // Fast
    attackSpeed: 0.55,
    radius: 12,
    targetsBuildingsOnly: false,
  },
  hog_rider: {
    maxHp: 800,
    damage: 150,
    range: 25,
    speed: 75, // Very fast
    attackSpeed: 0.6,
    radius: 12,
    targetsBuildingsOnly: true,
  }
};

export const CARDS: CardDef[] = [
  {
    id: 'knight',
    name: 'Knight',
    cost: 3,
    type: 'unit',
    unitType: 'knight',
    description: 'Tough melee fighter.',
    color: '#9ca3af', // gray
  },
  {
    id: 'archer',
    name: 'Archer',
    cost: 3,
    type: 'unit',
    unitType: 'archer',
    description: 'Ranged attacker.',
    color: '#f472b6', // pink
  },
  {
    id: 'giant',
    name: 'Giant',
    cost: 5,
    type: 'unit',
    unitType: 'giant',
    description: 'Slow, targets buildings.',
    color: '#fbbf24', // yellow
  },
  {
    id: 'fireball',
    name: 'Fireball',
    cost: 4,
    type: 'spell',
    spellDamage: 300,
    spellRadius: 50,
    description: 'Area damage spell.',
    color: '#ef4444', // red
  },
  {
    id: 'musketeer',
    name: 'Musketeer',
    cost: 4,
    type: 'unit',
    unitType: 'musketeer',
    description: 'High damage ranged.',
    color: '#a855f7', // purple
  },
  {
    id: 'mini_pekka',
    name: 'Mini P.E.K.K.A',
    cost: 4,
    type: 'unit',
    unitType: 'mini_pekka',
    description: 'High melee damage.',
    color: '#374151', // gray-700
  },
  {
    id: 'hog_rider',
    name: 'Hog Rider',
    cost: 4,
    type: 'unit',
    unitType: 'hog_rider',
    description: 'Fast, targets buildings.',
    color: '#ea580c', // orange-600
  },
  {
    id: 'arrows',
    name: 'Arrows',
    cost: 3,
    type: 'spell',
    spellDamage: 150,
    spellRadius: 80,
    description: 'Wide area damage.',
    color: '#3b82f6', // blue-500
  }
];

export const INITIAL_TOWERS = [
  // Player Towers
  { id: 'p_king', team: 'player', type: 'king', x: 200, y: 550, ...TOWER_STATS.king, hp: TOWER_STATS.king.maxHp, lastAttackTime: 0 },
  { id: 'p_left', team: 'player', type: 'princess', x: 80, y: 450, ...TOWER_STATS.princess, hp: TOWER_STATS.princess.maxHp, lastAttackTime: 0 },
  { id: 'p_right', team: 'player', type: 'princess', x: 320, y: 450, ...TOWER_STATS.princess, hp: TOWER_STATS.princess.maxHp, lastAttackTime: 0 },
  // Enemy Towers
  { id: 'e_king', team: 'enemy', type: 'king', x: 200, y: 50, ...TOWER_STATS.king, hp: TOWER_STATS.king.maxHp, lastAttackTime: 0 },
  { id: 'e_left', team: 'enemy', type: 'princess', x: 80, y: 150, ...TOWER_STATS.princess, hp: TOWER_STATS.princess.maxHp, lastAttackTime: 0 },
  { id: 'e_right', team: 'enemy', type: 'princess', x: 320, y: 150, ...TOWER_STATS.princess, hp: TOWER_STATS.princess.maxHp, lastAttackTime: 0 },
] as const;
