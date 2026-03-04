import { GameState, Tower, Unit, Projectile, Team, Position, CardDef } from './types';
import { GAME_WIDTH, GAME_HEIGHT, FPS, TICK_RATE, MAX_ELIXIR, ELIXIR_RATE, UNIT_STATS, INITIAL_TOWERS, CARDS } from './constants';

export class GameEngine {
  state: GameState;
  onStateChange: (state: GameState) => void;
  lastTick: number = 0;
  animationFrameId: number = 0;
  idCounter: number = 0;
  aiTimer: number = 0;
  enemyHand: CardDef[] = [];
  enemyDrawPile: CardDef[] = [];

  constructor(onStateChange: (state: GameState) => void) {
    this.onStateChange = onStateChange;
    this.state = this.getInitialState();
  }

  getInitialState(): GameState {
    const shuffled = [...CARDS].sort(() => Math.random() - 0.5);
    this.enemyHand = shuffled.slice(0, 4);
    this.enemyDrawPile = shuffled.slice(4, 8);
    return {
      towers: JSON.parse(JSON.stringify(INITIAL_TOWERS)),
      units: [],
      projectiles: [],
      effects: [],
      playerElixir: 5,
      enemyElixir: 5,
      timeRemaining: 180, // 3 minutes
      status: 'playing',
    };
  }

  start() {
    this.lastTick = performance.now();
    this.loop(this.lastTick);
  }

  stop() {
    cancelAnimationFrame(this.animationFrameId);
  }

  reset() {
    this.stop();
    this.state = this.getInitialState();
    this.idCounter = 0;
    this.start();
  }

  loop = (timestamp: number) => {
    const dt = (timestamp - this.lastTick) / 1000; // seconds
    this.lastTick = timestamp;

    if (this.state.status === 'playing') {
      this.update(dt);
      this.onStateChange({ ...this.state });
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  generateId() {
    return `entity_${this.idCounter++}`;
  }

  distance(a: Position, b: Position) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  update(dt: number) {
    const elixirMultiplier = this.state.timeRemaining <= 60 ? 2 : 1;
    
    // Update Elixir
    this.state.playerElixir = Math.min(MAX_ELIXIR, this.state.playerElixir + ELIXIR_RATE * elixirMultiplier * dt);
    this.state.enemyElixir = Math.min(MAX_ELIXIR, this.state.enemyElixir + ELIXIR_RATE * elixirMultiplier * dt);

    // Update Time
    this.state.timeRemaining -= dt;
    if (this.state.timeRemaining <= 0) {
      this.determineWinner();
      return;
    }

    this.updateAI(dt);

    const now = performance.now() / 1000;

    // Update Effects
    for (let i = this.state.effects.length - 1; i >= 0; i--) {
      const eff = this.state.effects[i];
      eff.duration -= dt;
      eff.radius = eff.maxRadius * (1 - eff.duration / eff.maxDuration);
      if (eff.duration <= 0) {
        this.state.effects.splice(i, 1);
      }
    }

    // Update Projectiles
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const p = this.state.projectiles[i];
      let reached = false;

      if (p.targetPos) {
        const dist = this.distance(p, p.targetPos);
        if (dist < 15) {
          reached = true;
        } else {
          const angle = Math.atan2(p.targetPos.y - p.y, p.targetPos.x - p.x);
          p.x += Math.cos(angle) * p.speed * dt;
          p.y += Math.sin(angle) * p.speed * dt;
        }
      } else if (p.targetId) {
        const targetEntity = this.state.towers.find(t => t.id === p.targetId) || this.state.units.find(u => u.id === p.targetId);
        if (!targetEntity) {
          this.state.projectiles.splice(i, 1);
          continue;
        }
        const dist = this.distance(p, targetEntity);
        if (dist < 15) {
          reached = true;
          targetEntity.hp -= p.damage;
        } else {
          const angle = Math.atan2(targetEntity.y - p.y, targetEntity.x - p.x);
          p.x += Math.cos(angle) * p.speed * dt;
          p.y += Math.sin(angle) * p.speed * dt;
        }
      }

      if (reached) {
        if (p.isAreaDamage && p.targetPos) {
          const targetTeam = p.team === 'player' ? 'enemy' : 'player';
          for (const tower of this.state.towers) {
            if (tower.team === targetTeam && this.distance(p.targetPos, tower) <= p.areaRadius!) {
              tower.hp -= p.damage;
            }
          }
          for (const unit of this.state.units) {
            if (unit.team === targetTeam && this.distance(p.targetPos, unit) <= p.areaRadius!) {
              unit.hp -= p.damage;
            }
          }
          this.state.effects.push({
            id: this.generateId(),
            type: 'explosion',
            x: p.targetPos.x,
            y: p.targetPos.y,
            radius: 0,
            maxRadius: p.areaRadius!,
            duration: 0.4,
            maxDuration: 0.4,
            color: '#ef4444'
          });
        }
        this.state.projectiles.splice(i, 1);
      }
    }

    // Update Towers
    for (const tower of this.state.towers) {
      if (tower.hp <= 0) continue;

      // Find target
      const enemies = this.state.units.filter(u => u.team !== tower.team && u.hp > 0);
      let closestEnemy = null;
      let closestDist = Infinity;

      for (const enemy of enemies) {
        const dist = this.distance(tower, enemy);
        if (dist < closestDist && dist <= tower.range) {
          closestDist = dist;
          closestEnemy = enemy;
        }
      }

      if (closestEnemy && now - tower.lastAttackTime >= 1 / tower.attackSpeed) {
        tower.lastAttackTime = now;
        this.state.projectiles.push({
          id: this.generateId(),
          targetId: closestEnemy.id,
          x: tower.x,
          y: tower.y,
          speed: 300,
          damage: tower.damage,
          team: tower.team
        });
      }
    }

    // Update Units
    for (const unit of this.state.units) {
      if (unit.hp <= 0) continue;

      // Find target
      let target = null;
      let closestDist = Infinity;

      const potentialTargets = unit.targetsBuildingsOnly 
        ? this.state.towers.filter(t => t.team !== unit.team && t.hp > 0)
        : [...this.state.towers.filter(t => t.team !== unit.team && t.hp > 0), ...this.state.units.filter(u => u.team !== unit.team && u.hp > 0)];

      // If unit has a target, keep it unless it's dead or out of range (for non-building targeters)
      if (unit.targetId) {
        const currentTarget = potentialTargets.find(t => t.id === unit.targetId);
        if (currentTarget) {
          target = currentTarget;
          closestDist = this.distance(unit, target);
        } else {
          unit.targetId = null;
        }
      }

      if (!target) {
        for (const pt of potentialTargets) {
          const dist = this.distance(unit, pt);
          // Prefer towers in the same lane (left/right) if possible, but simple distance is okay for now
          // Add a slight bias to stay in lane
          const laneBias = Math.abs(unit.x - pt.x) * 0.5; 
          const effectiveDist = dist + laneBias;

          if (effectiveDist < closestDist) {
            closestDist = effectiveDist;
            target = pt;
          }
        }
        if (target) {
          unit.targetId = target.id;
        }
      }

      if (target) {
        const dist = this.distance(unit, target);
        const attackRange = unit.range + target.radius;

        if (dist <= attackRange) {
          // Attack
          if (now - unit.lastAttackTime >= 1 / unit.attackSpeed) {
            unit.lastAttackTime = now;
            if (unit.range > 50) {
              // Ranged attack (projectile)
              this.state.projectiles.push({
                id: this.generateId(),
                targetId: target.id,
                x: unit.x,
                y: unit.y,
                speed: 300,
                damage: unit.damage,
                team: unit.team
              });
            } else {
              // Melee attack
              target.hp -= unit.damage;
            }
          }
        } else {
          // Move towards target
          // Simple pathing: straight line
          // If crossing river (y=300), move to nearest bridge (x=80 or x=320)
          let moveTargetX = target.x;
          let moveTargetY = target.y;

          const isCrossingRiver = (unit.team === 'player' && unit.y > 300 && target.y < 300) || 
                                  (unit.team === 'enemy' && unit.y < 300 && target.y > 300);

          if (isCrossingRiver) {
            // Move to nearest bridge
            const bridgeX = unit.x < GAME_WIDTH / 2 ? 80 : 320;
            moveTargetX = bridgeX;
            moveTargetY = 300;
          }

          const angle = Math.atan2(moveTargetY - unit.y, moveTargetX - unit.x);
          unit.x += Math.cos(angle) * unit.speed * dt;
          unit.y += Math.sin(angle) * unit.speed * dt;
        }
      }
    }

    // Clean up dead entities
    const deadTowers = this.state.towers.filter(t => t.hp <= 0);
    this.state.towers = this.state.towers.filter(t => t.hp > 0);
    this.state.units = this.state.units.filter(u => u.hp > 0);

    // Check win condition
    for (const tower of deadTowers) {
      if (tower.type === 'king') {
        this.state.status = tower.team === 'player' ? 'loss' : 'win';
      }
    }
  }

  updateAI(dt: number) {
    this.aiTimer += dt;
    if (this.aiTimer < 0.5) return; // Evaluate every 0.5s
    this.aiTimer = 0;

    const threats = this.state.units.filter(u => u.team === 'player' && u.y < 350);
    let played = false;

    if (threats.length > 0) {
      // Defend
      // Check for spell opportunity (clustered units)
      if (threats.length >= 2 && this.state.enemyElixir >= 3) {
        const spellIdx = this.enemyHand.findIndex(c => c.type === 'spell');
        if (spellIdx !== -1 && this.state.enemyElixir >= this.enemyHand[spellIdx].cost) {
          // Find center of mass
          const avgX = threats.reduce((sum, u) => sum + u.x, 0) / threats.length;
          const avgY = threats.reduce((sum, u) => sum + u.y, 0) / threats.length;
          this.playEnemyCard(spellIdx, avgX, avgY);
          played = true;
        }
      }

      if (!played) {
        // Find closest threat to our towers
        let closestThreat = threats[0];
        let minDist = Infinity;
        for (const t of threats) {
          const distToKing = this.distance(t, {x: 200, y: 50});
          if (distToKing < minDist) { minDist = distToKing; closestThreat = t; }
        }

        // Spawn defender
        const defenderIdx = this.enemyHand.findIndex(c => c.type === 'unit' && c.unitType !== 'giant');
        if (defenderIdx !== -1 && this.state.enemyElixir >= this.enemyHand[defenderIdx].cost) {
          // Spawn slightly in front of the threat
          const spawnX = Math.max(20, Math.min(GAME_WIDTH - 20, closestThreat.x));
          const spawnY = Math.max(50, closestThreat.y - 40);
          this.playEnemyCard(defenderIdx, spawnX, spawnY);
          played = true;
        }
      }
    }

    if (!played && this.state.enemyElixir >= 9) {
      // Attack
      const giantIdx = this.enemyHand.findIndex(c => c.unitType === 'giant');
      if (giantIdx !== -1) {
        // Spawn giant at back
        const laneX = Math.random() > 0.5 ? 80 : 320;
        this.playEnemyCard(giantIdx, laneX, 50);
      } else {
        // Spawn anything at back
        const anyUnitIdx = this.enemyHand.findIndex(c => c.type === 'unit');
        if (anyUnitIdx !== -1) {
          const laneX = Math.random() > 0.5 ? 80 : 320;
          this.playEnemyCard(anyUnitIdx, laneX, 50);
        }
      }
    }
  }

  playEnemyCard(index: number, x: number, y: number) {
    const card = this.enemyHand[index];
    this.state.enemyElixir -= card.cost;
    if (card.type === 'unit') {
      this.spawnUnit('enemy', card.unitType!, x, y);
    } else if (card.type === 'spell') {
      this.castSpell('enemy', card, x, y);
    }
    const drawnCard = this.enemyDrawPile[0];
    this.enemyHand[index] = drawnCard;
    this.enemyDrawPile = [...this.enemyDrawPile.slice(1), card];
  }

  determineWinner() {
    const playerTowers = this.state.towers.filter(t => t.team === 'player').length;
    const enemyTowers = this.state.towers.filter(t => t.team === 'enemy').length;
    
    if (playerTowers > enemyTowers) this.state.status = 'win';
    else if (enemyTowers > playerTowers) this.state.status = 'loss';
    else this.state.status = 'draw';
  }

  spawnUnit(team: Team, type: 'knight' | 'archer' | 'giant' | 'musketeer' | 'mini_pekka' | 'hog_rider', x: number, y: number) {
    const stats = UNIT_STATS[type];
    this.state.units.push({
      id: this.generateId(),
      team,
      type,
      x,
      y,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      speed: stats.speed,
      range: stats.range,
      damage: stats.damage,
      attackSpeed: stats.attackSpeed,
      lastAttackTime: 0,
      radius: stats.radius,
      targetId: null,
      targetsBuildingsOnly: stats.targetsBuildingsOnly
    });
  }

  castSpell(team: Team, card: CardDef, x: number, y: number) {
    if (!card.spellDamage || !card.spellRadius) return;

    // Find King tower to spawn projectile from
    const kingTower = this.state.towers.find(t => t.team === team && t.type === 'king');
    const startX = kingTower ? kingTower.x : (team === 'player' ? GAME_WIDTH / 2 : GAME_WIDTH / 2);
    const startY = kingTower ? kingTower.y : (team === 'player' ? GAME_HEIGHT : 0);

    this.state.projectiles.push({
      id: this.generateId(),
      targetPos: { x, y },
      x: startX,
      y: startY,
      speed: 400,
      damage: card.spellDamage,
      team: team,
      isAreaDamage: true,
      areaRadius: card.spellRadius,
      isSpell: true
    });
  }

  playCard(card: CardDef, x: number, y: number): boolean {
    if (this.state.playerElixir < card.cost) return false;

    // Validate placement (player can only place on their half, unless tower is destroyed)
    // Simplified: player can only place y > 300
    if (card.type === 'unit' && y < 300) {
      // Check if enemy princess tower is destroyed to allow deeper placement
      const enemyLeftDead = !this.state.towers.find(t => t.id === 'e_left');
      const enemyRightDead = !this.state.towers.find(t => t.id === 'e_right');
      
      let valid = false;
      if (enemyLeftDead && x < 200 && y > 150) valid = true;
      if (enemyRightDead && x >= 200 && y > 150) valid = true;

      if (!valid) return false;
    }

    this.state.playerElixir -= card.cost;

    if (card.type === 'unit' && card.unitType) {
      this.spawnUnit('player', card.unitType, x, y);
    } else if (card.type === 'spell') {
      this.castSpell('player', card, x, y);
    }

    return true;
  }
}
