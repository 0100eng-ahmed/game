import { WORLD_H } from './config';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

const POOL_SIZE = 96;

export class ParticlePool {
  private readonly pool: Particle[];
  private cursor = 0;

  constructor() {
    this.pool = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      r: 255,
      g: 180,
      b: 60,
    }));
  }

  clear(): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i].active = false;
    }
  }

  emit(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    r: number,
    g: number,
    b: number
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.size = size;
    p.r = r;
    p.g = g;
    p.b = b;
  }

  emitBurst(
    x: number,
    y: number,
    count: number,
    speed: number,
    r: number,
    g: number,
    b: number,
    size = 3
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.5 + Math.random() * 0.7);
      this.emit(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        18 + Math.floor(Math.random() * 16),
        size,
        r,
        g,
        b
      );
    }
  }

  emitDust(x: number, y: number, count = 5): void {
    for (let i = 0; i < count; i++) {
      const vx = (Math.random() - 0.5) * 2.2;
      const vy = 0.4 + Math.random() * 1.1;
      this.emit(x + (Math.random() - 0.5) * 14, y + 2, vx, vy, 14, 2.5, 165, 175, 195);
    }
  }

  update(): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life--;
      if (p.life <= 0) p.active = false;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${alpha.toFixed(3)})`;
      const cy = WORLD_H - p.y;
      ctx.fillRect(p.x - p.size / 2, cy - p.size / 2, p.size, p.size);
    }
  }
}
