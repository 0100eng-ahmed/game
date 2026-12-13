import {
  BAT_RANGE,
  BAT_SPEED,
  CRAWLER_SPEED,
  FREEZE_FACTOR,
  GHOST_SPEED,
  GRAVITY,
  MAX_ENEMIES,
  MAX_FALL,
  MAX_OIL_DROPS,
  WORLD_H,
  WORLD_W,
} from './config';
import { createEnemy } from './levels';
import { rectsOverlap } from './physics';
import type { Enemy, OilDrop, Platform, Player } from './types';

function solidAt(platforms: readonly Platform[], px: number, py: number): boolean {
  for (let i = 0; i < platforms.length; i++) {
    const q = platforms[i];
    if (px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h) {
      return true;
    }
  }
  return false;
}

export function updateFreeze(
  e: Enemy,
  player: Player,
  lx: number,
  ly: number,
  lr: number
): void {
  const dx = e.x + e.w / 2 - lx;
  const dy = e.y + e.h / 2 - ly;
  const lit = Math.hypot(dx, dy) < lr * FREEZE_FACTOR;
  e.frozenFrames = lit ? e.frozenFrames + 1 : 0;
  e.frozen = lit;

  if (e.type === 'ghost') {
    const side = e.x + e.w / 2 - (player.x + player.w / 2);
    if (side * player.facing > 0) {
      e.frozen = true;
    }
  }
}

function moveCrawlerY(e: Enemy, platforms: readonly Platform[]): void {
  e.vy -= GRAVITY;
  if (e.vy < -MAX_FALL) e.vy = -MAX_FALL;
  e.y += e.vy;
  e.onGround = false;
  for (let i = 0; i < platforms.length; i++) {
    const q = platforms[i];
    if (!rectsOverlap(e, q)) continue;
    if (e.vy < 0) {
      e.y = q.y + q.h;
      e.vy = 0;
      e.onGround = true;
    } else {
      e.y = q.y - e.h;
      e.vy = 0;
    }
  }
}

function moveCrawlerX(
  e: Enemy,
  platforms: readonly Platform[],
  speedMul: number
): void {
  if (e.frozen || !e.onGround) return;
  const probeX = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
  if (!solidAt(platforms, probeX, e.y - 2)) {
    e.dir = e.dir > 0 ? -1 : 1;
    return;
  }
  e.x += e.dir * CRAWLER_SPEED * speedMul;
  for (let i = 0; i < platforms.length; i++) {
    const q = platforms[i];
    if (!rectsOverlap(e, q)) continue;
    e.x = e.dir > 0 ? q.x - e.w : q.x + q.w;
    e.dir = e.dir > 0 ? -1 : 1;
  }
  if (e.x < 0) {
    e.x = 0;
    e.dir = 1;
  }
  if (e.x + e.w > WORLD_W) {
    e.x = WORLD_W - e.w;
    e.dir = -1;
  }
}

function moveBat(e: Enemy, player: Player, speedMul: number): void {
  if (e.frozen) return;
  const dx = player.x + player.w / 2 - (e.x + e.w / 2);
  const dy = player.y + player.h / 2 - (e.y + e.h / 2);
  const dist = Math.hypot(dx, dy);
  if (dist < BAT_RANGE && dist > 1.0) {
    e.x += (dx / dist) * BAT_SPEED * speedMul;
    e.y += (dy / dist) * BAT_SPEED * speedMul;
    e.dir = dx >= 0 ? 1 : -1;
  } else {
    e.y += Math.sin(e.phase) * 0.6;
  }
}

function moveGhost(e: Enemy, player: Player, speedMul: number): void {
  if (e.frozen) return;
  const dx = player.x + player.w / 2 - (e.x + e.w / 2);
  const dy = player.y + player.h / 2 - (e.y + e.h / 2);
  const dist = Math.hypot(dx, dy);
  if (dist < 1.0) return;
  e.x += (dx / dist) * GHOST_SPEED * speedMul;
  e.y += (dy / dist) * GHOST_SPEED * speedMul;
  e.dir = dx >= 0 ? 1 : -1;
}

export function updateEnemies(
  enemies: Enemy[],
  platforms: readonly Platform[],
  player: Player,
  lx: number,
  ly: number,
  lr: number,
  speedMul: number
): void {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    e.phase += 0.1;
    updateFreeze(e, player, lx, ly, lr);
    if (e.type === 'crawler') {
      moveCrawlerY(e, platforms);
      moveCrawlerX(e, platforms, speedMul);
    } else if (e.type === 'ghost') {
      moveGhost(e, player, speedMul);
    } else {
      moveBat(e, player, speedMul);
    }
  }
}

export function findEnemyTouchingPlayer(
  enemies: readonly Enemy[],
  player: Player
): number {
  for (let i = 0; i < enemies.length; i++) {
    if (rectsOverlap(player, enemies[i])) return i;
  }
  return -1;
}

export function purgeFrozenEnemies(
  enemies: Enemy[],
  thresholdFrames: number
): Enemy[] {
  const dissolved: Enemy[] = [];
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].frozenFrames >= thresholdFrames) {
      dissolved.push(enemies[i]);
      enemies.splice(i, 1);
    }
  }
  return dissolved;
}

export interface SpawnerState {
  oilTimer: number;
  enemyTimer: number;
  nextEnemyId: number;
}

const FLOOR_Y = 40;
const MAX_DROPS_ON_MAP = 6;

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function spawnSurvivalOil(
  drops: OilDrop[],
  platforms: readonly Platform[],
  rng: () => number = Math.random
): boolean {
  const activeCount = drops.reduce((acc, d) => acc + (d.active ? 1 : 0), 0);
  if (platforms.length === 0 || activeCount >= MAX_DROPS_ON_MAP) return false;
  const p = platforms[randInt(rng, 0, platforms.length - 1)];
  const span = Math.max(0, Math.floor(p.w - 40));
  const x = p.x + 20 + randInt(rng, 0, span);
  const y = p.y + p.h + 20;

  for (let i = 0; i < drops.length; i++) {
    if (!drops[i].active) {
      drops[i].x = x;
      drops[i].y = y;
      drops[i].phase = i * 1.3;
      drops[i].active = true;
      return true;
    }
  }
  if (drops.length >= MAX_OIL_DROPS) return false;
  drops.push({ x, y, phase: drops.length * 1.3, active: true });
  return true;
}

export function spawnSurvivalEnemy(
  enemies: Enemy[],
  spawner: SpawnerState,
  player: Player,
  danger: number,
  rng: () => number = Math.random
): Enemy | null {
  if (enemies.length >= MAX_ENEMIES) return null;
  const right = player.x < WORLD_W / 2;
  const maxGhosts = danger >= 5 ? 2 : danger >= 1 ? 1 : 0;
  const ghostCount = enemies.filter((e) => e.type === 'ghost').length;

  if (ghostCount < maxGhosts && randInt(rng, 1, 100) <= 50) {
    const gx = right ? randInt(rng, 560, 740) : randInt(rng, 20, 220);
    const gy = randInt(rng, 180, 420);
    const e = createEnemy(spawner.nextEnemyId++, 'ghost', gx, gy);
    enemies.push(e);
    return e;
  }

  const batChance = Math.min(65, 25 + danger * 8);
  if (randInt(rng, 1, 100) <= batChance) {
    const bx = right ? randInt(rng, 500, 740) : randInt(rng, 20, 260);
    const e = createEnemy(spawner.nextEnemyId++, 'bat', bx, WORLD_H - 50);
    enemies.push(e);
    return e;
  }

  const cx = right ? WORLD_W - 40 : 10;
  const e = createEnemy(spawner.nextEnemyId++, 'crawler', cx, FLOOR_Y);
  e.dir = right ? -1 : 1;
  enemies.push(e);
  return e;
}

export function createSpawnerState(
  drops: OilDrop[],
  platforms: readonly Platform[],
  rng: () => number = Math.random
): SpawnerState {
  for (let i = 0; i < 4; i++) {
    spawnSurvivalOil(drops, platforms, rng);
  }
  return {
    oilTimer: 200,
    enemyTimer: 480, // ~8 seconds before first enemy spawns
    nextEnemyId: 100,
  };
}

export function updateSpawner(
  spawner: SpawnerState,
  drops: OilDrop[],
  enemies: Enemy[],
  platforms: readonly Platform[],
  player: Player,
  danger: number,
  rng: () => number = Math.random
): void {
  if (--spawner.oilTimer <= 0) {
    spawnSurvivalOil(drops, platforms, rng);
    spawner.oilTimer = 200 + danger * 20;
  }
  if (--spawner.enemyTimer <= 0) {
    const cap = Math.min(MAX_ENEMIES - 2, 3 + Math.floor(danger / 2));
    if (enemies.length < cap) {
      spawnSurvivalEnemy(enemies, spawner, player, danger, rng);
    }
    spawner.enemyTimer = Math.max(150, 330 - danger * 20);
  }
}
