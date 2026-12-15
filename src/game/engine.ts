import {
  DISSOLVE_FRAMES,
  ENEMY_HIT_OIL,
  FALL_OIL,
  GAME_ART_SCALE,
  FLASH_FRAMES,
  HIT_INVULN,
  KNOCK_FRAMES,
  KNOCK_HOP,
  KNOCK_SPEED,
  LEVEL_COUNT,
  LEVEL_DRAIN_MUL,
  LEVEL_SPEED_MUL,
  LIGHT_MAX_R,
  LIGHT_MIN_R,
  OIL_DRAIN,
  OIL_MAX,
  OIL_PICKUP,
} from './config';
import {
  createSpawnerState,
  findEnemyTouchingPlayer,
  purgeFrozenEnemies,
  type SpawnerState,
  updateEnemies,
  updateSpawner,
} from './enemyAi';
import { LEVEL_NAMES, loadLevel } from './levels';
import { createPlayer, movePlayer, rectsOverlap } from './physics';
import type {
  Door,
  Enemy,
  GameMode,
  HudSnapshot,
  InputState,
  OilDrop,
  Platform,
  Player,
  ProgressData,
  ResultInfo,
} from './types';

export interface GameEventBatch {
  jumped: boolean;
  landed: boolean;
  oilPickedUp: number;
  hitEnemy: boolean;
  fellInPit: boolean;
  dissolvedCount: number;
  dissolvedPositions: Array<{ x: number; y: number }>;
  pickupPositions: Array<{ x: number; y: number }>;
  finished: ResultInfo | null;
}

export interface GameWorld {
  mode: GameMode;
  level: number;
  levelName: string;
  platforms: Platform[];
  drops: OilDrop[];
  enemies: Enemy[];
  door: Door;
  player: Player;
  startX: number;
  startY: number;
  oil: number;
  drainMul: number;
  speedMul: number;
  invulnFrames: number;
  flashFrames: number;
  hitstopFrames: number;
  trauma: number;
  runFrames: number;
  dropsGot: number;
  dropsTotal: number;
  paused: boolean;
  won: boolean;
  lost: boolean;
  result: ResultInfo | null;
  spawner: SpawnerState | null;
}

export function survivalDanger(runFrames: number): number {
  const d = Math.floor(runFrames / 1200);
  return d > 9 ? 9 : d;
}

export function oilLevelFraction(oil: number): number {
  return Math.max(0, Math.min(1, oil / OIL_MAX));
}

export function oilLightRadius(oil: number): number {
  return LIGHT_MIN_R + (LIGHT_MAX_R - LIGHT_MIN_R) * oilLevelFraction(oil);
}

export function getLightCenter(player: Player): { lx: number; ly: number } {
  return {
    lx: player.x + player.w / 2,
    ly: player.y + player.h * 0.55,
  };
}

export function createGameWorld(
  mode: GameMode,
  level: number,
  rng: () => number = Math.random
): GameWorld {
  const loaded = loadLevel(mode === 'levels' ? level : 0);
  const inLevel = mode === 'levels' && level >= 1 && level <= LEVEL_COUNT;
  const drainMul = inLevel ? LEVEL_DRAIN_MUL[level - 1] : 1.0;
  const speedMul = inLevel ? LEVEL_SPEED_MUL[level - 1] : 1.0;

  let spawner: SpawnerState | null = null;
  if (mode === 'survival') {
    spawner = createSpawnerState(loaded.drops, loaded.platforms, rng);
  }

  return {
    mode,
    level,
    levelName: mode === 'levels' ? LEVEL_NAMES[level - 1] : 'Endless Cavern',
    platforms: loaded.platforms,
    drops: loaded.drops,
    enemies: loaded.enemies,
    door: loaded.door,
    player: createPlayer(loaded.startX, loaded.startY),
    startX: loaded.startX,
    startY: loaded.startY,
    oil: OIL_MAX,
    drainMul,
    speedMul,
    invulnFrames: 0,
    flashFrames: 0,
    hitstopFrames: 0,
    trauma: 0,
    runFrames: 0,
    dropsGot: 0,
    dropsTotal: loaded.drops.filter((d) => d.active).length,
    paused: false,
    won: false,
    lost: false,
    result: null,
    spawner,
  };
}

export function addOil(world: GameWorld, delta: number): void {
  world.oil = Math.max(0, Math.min(OIL_MAX, world.oil + delta));
}

function buildResult(
  world: GameWorld,
  reachedDoor: boolean,
  progress: ProgressData
): ResultInfo {
  const seconds = Math.floor(world.runFrames / 60);
  const oilFrac = oilLevelFraction(world.oil);
  const oilPercent = Math.round(oilFrac * 100);
  if (world.mode === 'survival') {
    const newBest = seconds > progress.bestSurvival;
    return {
      kind: 'survival',
      seconds,
      oilPercent,
      stars: 0,
      dropsGot: world.dropsGot,
      dropsTotal: world.dropsTotal,
      lastLevel: false,
      best: Math.max(progress.bestSurvival, seconds),
      newBest,
      danger: survivalDanger(world.runFrames),
      level: 0,
      levelName: 'Survival',
    };
  }
  if (reachedDoor) {
    const stars = oilFrac >= 0.6 ? 3 : oilFrac >= 0.3 ? 2 : 1;
    return {
      kind: 'won',
      seconds,
      oilPercent,
      stars,
      dropsGot: world.dropsGot,
      dropsTotal: world.dropsTotal,
      lastLevel: world.level >= LEVEL_COUNT,
      best: progress.bestSurvival,
      newBest: false,
      danger: 0,
      level: world.level,
      levelName: world.levelName,
    };
  }
  return {
    kind: 'lost',
    seconds,
    oilPercent: 0,
    stars: 0,
    dropsGot: world.dropsGot,
    dropsTotal: world.dropsTotal,
    lastLevel: world.level >= LEVEL_COUNT,
    best: progress.bestSurvival,
    newBest: false,
    danger: 0,
    level: world.level,
    levelName: world.levelName,
  };
}

export function stepGameWorld(
  world: GameWorld,
  input: InputState,
  progress: ProgressData,
  rng: () => number = Math.random
): GameEventBatch {
  const events: GameEventBatch = {
    jumped: false,
    landed: false,
    oilPickedUp: 0,
    hitEnemy: false,
    fellInPit: false,
    dissolvedCount: 0,
    dissolvedPositions: [],
    pickupPositions: [],
    finished: null,
  };

  if (world.paused || world.won || world.lost) {
    return events;
  }

  // Visual timers tick even during brief hitstop
  if (world.flashFrames > 0) world.flashFrames--;
  if (world.trauma > 0) world.trauma = Math.max(0, world.trauma - 0.045);

  if (world.hitstopFrames > 0) {
    world.hitstopFrames--;
    return events;
  }

  if (world.oil <= 0) {
    world.lost = true;
    world.result = buildResult(world, false, progress);
    events.finished = world.result;
    return events;
  }

  world.runFrames++;

  const moveRes = movePlayer(world.player, world.platforms, input);
  events.jumped = moveRes.jumped;
  events.landed = moveRes.landed;

  // Update & collect oil drops
  for (let i = 0; i < world.drops.length; i++) {
    const d = world.drops[i];
    d.phase += 0.08;
    if (!d.active) continue;
    const cy = d.y + Math.sin(d.phase) * 3.0;
    const hit =
      world.player.x < d.x + 8 * GAME_ART_SCALE &&
      world.player.x + world.player.w > d.x - 8 * GAME_ART_SCALE &&
      world.player.y < cy + 10 * GAME_ART_SCALE &&
      world.player.y + world.player.h > cy - 9 * GAME_ART_SCALE;
    if (hit) {
      d.active = false;
      events.oilPickedUp++;
      events.pickupPositions.push({ x: d.x, y: cy });
    }
  }
  if (events.oilPickedUp > 0) {
    addOil(world, events.oilPickedUp * OIL_PICKUP);
    world.dropsGot += events.oilPickedUp;
  }

  // Survival difficulty & spawner
  if (world.mode === 'survival' && world.spawner) {
    const danger = survivalDanger(world.runFrames);
    world.drainMul = 1.0 + 0.12 * danger;
    world.speedMul = 1.0 + 0.07 * danger;
    updateSpawner(
      world.spawner,
      world.drops,
      world.enemies,
      world.platforms,
      world.player,
      danger,
      rng
    );
  }

  // Drain oil
  addOil(world, -OIL_DRAIN * world.drainMul);

  // Update enemies
  const { lx, ly } = getLightCenter(world.player);
  const lr = oilLightRadius(world.oil);
  updateEnemies(
    world.enemies,
    world.platforms,
    world.player,
    lx,
    ly,
    lr,
    world.speedMul
  );

  // Survival dissolve
  if (world.mode === 'survival') {
    const dissolved = purgeFrozenEnemies(world.enemies, DISSOLVE_FRAMES);
    if (dissolved.length > 0) {
      events.dissolvedCount = dissolved.length;
      for (const e of dissolved) {
        events.dissolvedPositions.push({ x: e.x + e.w / 2, y: e.y + e.h / 2 });
      }
    }
  }

  // Enemy collision
  if (world.invulnFrames > 0) {
    world.invulnFrames--;
  } else {
    const hitIdx = findEnemyTouchingPlayer(world.enemies, world.player);
    if (hitIdx >= 0) {
      const e = world.enemies[hitIdx];
      addOil(world, -ENEMY_HIT_OIL);
      world.invulnFrames = HIT_INVULN;
      const enemyCenterX = e.x + e.w / 2;
      const dir = world.player.x + world.player.w / 2 < enemyCenterX ? -1 : 1;
      world.player.knockVx = dir * KNOCK_SPEED;
      world.player.knockFrames = KNOCK_FRAMES;
      world.player.vy = KNOCK_HOP;
      world.player.onGround = false;
      world.flashFrames = FLASH_FRAMES;
      world.hitstopFrames = 3; // crisp 50ms hitstop
      world.trauma = Math.min(1, world.trauma + 0.65);
      events.hitEnemy = true;
    }
  }

  // Pit fall
  if (world.player.y < -60) {
    addOil(world, -FALL_OIL);
    world.player = createPlayer(world.startX, world.startY);
    world.invulnFrames = HIT_INVULN;
    world.flashFrames = FLASH_FRAMES;
    world.hitstopFrames = 3;
    world.trauma = Math.min(1, world.trauma + 0.55);
    events.fellInPit = true;
  }

  // Exit door win check
  if (
    world.mode === 'levels' &&
    world.door.active &&
    rectsOverlap(world.player, world.door)
  ) {
    world.won = true;
    world.result = buildResult(world, true, progress);
    events.finished = world.result;
  }

  return events;
}

export function getHudSnapshot(
  world: GameWorld,
  progress: ProgressData
): HudSnapshot {
  return {
    mode: world.mode,
    level: world.level,
    levelName: world.levelName,
    oilPercent: Math.round(oilLevelFraction(world.oil) * 100),
    seconds: Math.floor(world.runFrames / 60),
    bestSurvival: progress.bestSurvival,
    danger: world.mode === 'survival' ? survivalDanger(world.runFrames) : 0,
    dropsGot: world.dropsGot,
    dropsTotal: world.dropsTotal,
    paused: world.paused,
    result: world.result,
  };
}
