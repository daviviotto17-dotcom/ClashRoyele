import { GameState, Tower, Unit, Projectile } from './types';
import { GAME_WIDTH, GAME_HEIGHT } from './constants';

export class GameRenderer {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  render(state: GameState) {
    this.ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Board
    this.drawBoard();

    // Draw Towers
    for (const tower of state.towers) {
      this.drawTower(tower);
    }

    // Draw Units
    for (const unit of state.units) {
      this.drawUnit(unit);
    }

    // Draw Projectiles
    for (const projectile of state.projectiles) {
      this.drawProjectile(projectile);
    }

    // Draw Effects
    for (const effect of state.effects) {
      this.drawEffect(effect);
    }

    // Draw UI Overlay
    this.drawUI(state);
  }

  drawBoard() {
    // Grass
    this.ctx.fillStyle = '#a3e635'; // lime-400
    this.ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // River
    this.ctx.fillStyle = '#38bdf8'; // sky-400
    this.ctx.fillRect(0, 280, GAME_WIDTH, 40);

    // Bridges
    this.ctx.fillStyle = '#d4d4d8'; // zinc-300
    this.ctx.fillRect(60, 280, 40, 40); // Left bridge
    this.ctx.fillRect(300, 280, 40, 40); // Right bridge

    // Center line (visual only)
    this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();
    this.ctx.moveTo(GAME_WIDTH / 2, 0);
    this.ctx.lineTo(GAME_WIDTH / 2, GAME_HEIGHT);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  drawTower(tower: Tower) {
    this.ctx.save();
    this.ctx.translate(tower.x, tower.y);

    // Base
    this.ctx.fillStyle = tower.team === 'player' ? '#3b82f6' : '#ef4444'; // blue-500 : red-500
    this.ctx.beginPath();
    this.ctx.arc(0, 0, tower.radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#1e3a8a';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Health Bar
    this.drawHealthBar(0, -tower.radius - 10, tower.hp, tower.maxHp, 40);

    this.ctx.restore();
  }

  drawUnit(unit: Unit) {
    this.ctx.save();
    this.ctx.translate(unit.x, unit.y);

    // Body
    this.ctx.fillStyle = unit.team === 'player' ? '#60a5fa' : '#f87171'; // blue-400 : red-400
    
    if (unit.type === 'giant') {
      this.ctx.fillStyle = unit.team === 'player' ? '#1d4ed8' : '#b91c1c'; // darker
    } else if (unit.type === 'archer') {
      this.ctx.fillStyle = unit.team === 'player' ? '#93c5fd' : '#fca5a5'; // lighter
    } else if (unit.type === 'musketeer') {
      this.ctx.fillStyle = unit.team === 'player' ? '#a855f7' : '#c084fc'; // purple
    } else if (unit.type === 'mini_pekka') {
      this.ctx.fillStyle = unit.team === 'player' ? '#374151' : '#4b5563'; // dark gray
    } else if (unit.type === 'hog_rider') {
      this.ctx.fillStyle = unit.team === 'player' ? '#ea580c' : '#f97316'; // orange
    }

    this.ctx.beginPath();
    this.ctx.arc(0, 0, unit.radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    // Health Bar
    this.drawHealthBar(0, -unit.radius - 5, unit.hp, unit.maxHp, 20);

    this.ctx.restore();
  }

  drawProjectile(projectile: Projectile) {
    this.ctx.save();
    this.ctx.translate(projectile.x, projectile.y);

    if (projectile.isSpell) {
      this.ctx.fillStyle = '#ef4444'; // red-500
      this.ctx.beginPath();
      this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.shadowColor = '#f97316'; // orange-500
      this.ctx.shadowBlur = 15;
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    } else {
      this.ctx.fillStyle = '#fbbf24'; // amber-400
      this.ctx.beginPath();
      this.ctx.arc(0, 0, 3, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  drawEffect(effect: any) {
    this.ctx.save();
    this.ctx.translate(effect.x, effect.y);
    
    this.ctx.globalAlpha = effect.duration / effect.maxDuration;
    this.ctx.fillStyle = effect.color;
    
    this.ctx.beginPath();
    this.ctx.arc(0, 0, effect.radius, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.restore();
  }

  drawHealthBar(x: number, y: number, hp: number, maxHp: number, width: number) {
    const height = 4;
    const percent = Math.max(0, hp / maxHp);

    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(x - width / 2, y - height / 2, width, height);

    this.ctx.fillStyle = percent > 0.5 ? '#22c55e' : percent > 0.2 ? '#eab308' : '#ef4444';
    this.ctx.fillRect(x - width / 2, y - height / 2, width * percent, height);
  }

  drawUI(state: GameState) {
    // Time remaining
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 16px sans-serif';
    this.ctx.textAlign = 'right';
    const mins = Math.floor(state.timeRemaining / 60);
    const secs = Math.floor(state.timeRemaining % 60).toString().padStart(2, '0');
    this.ctx.fillText(`Time: ${mins}:${secs}`, GAME_WIDTH - 10, 20);

    if (state.timeRemaining <= 60 && state.timeRemaining > 0) {
      this.ctx.fillStyle = '#facc15'; // yellow-400
      this.ctx.font = 'bold 20px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('2x ELIXIR', GAME_WIDTH / 2, 30);
    }

    // Game Over Text
    if (state.status !== 'playing') {
      this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
      this.ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.ctx.fillStyle = state.status === 'win' ? '#4ade80' : state.status === 'loss' ? '#f87171' : '#facc15';
      this.ctx.font = 'bold 48px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(state.status.toUpperCase(), GAME_WIDTH / 2, GAME_HEIGHT / 2);
    }
  }
}
