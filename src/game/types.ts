export type Team = 'player' | 'enemy';

export interface Position {
  x: number;
  y: number;
}

export interface Entity extends Position {
  id: string;
  team: Team;
  hp: number;
  maxHp: number;
  radius: number;
}

export interface Tower extends Entity {
  type: 'king' | 'princess';
  range: number;
  damage: number;
  attackSpeed: number; // attacks per second
  lastAttackTime: number;
}

export interface Unit extends Entity {
  type: 'knight' | 'archer' | 'giant' | 'musketeer' | 'mini_pekka' | 'hog_rider';
  speed: number;
  range: number;
  damage: number;
  attackSpeed: number;
  lastAttackTime: number;
  targetId: string | null;
  targetsBuildingsOnly: boolean;
}

export interface Projectile extends Position {
  id: string;
  targetId?: string | null;
  targetPos?: Position | null;
  speed: number;
  damage: number;
  team: Team;
  isAreaDamage?: boolean;
  areaRadius?: number;
  isSpell?: boolean;
}

export interface VisualEffect extends Position {
  id: string;
  type: 'explosion';
  radius: number;
  maxRadius: number;
  duration: number;
  maxDuration: number;
  color: string;
}

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  type: 'unit' | 'spell';
  unitType?: 'knight' | 'archer' | 'giant' | 'musketeer' | 'mini_pekka' | 'hog_rider';
  spellDamage?: number;
  spellRadius?: number;
  description: string;
  color: string;
}

export interface GameState {
  towers: Tower[];
  units: Unit[];
  projectiles: Projectile[];
  effects: VisualEffect[];
  playerElixir: number;
  enemyElixir: number;
  timeRemaining: number;
  status: 'playing' | 'win' | 'loss' | 'draw';
}
