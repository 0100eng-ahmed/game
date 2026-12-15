import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISSOLVE_FRAMES,
  GAME_ART_SCALE,
  ENEMY_HIT_OIL,
  JUMP_SPEED,
  LEVEL_COUNT,
  LIGHT_MAX_R,
  LIGHT_MIN_R,
  OIL_MAX,
  OIL_PICKUP,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
} from './config';
import {
  createGameWorld,
  oilLightRadius,
  stepGameWorld,
  survivalDanger,
} from './engine';
import { updateFreeze } from './enemyAi';
import { createEnemy, loadLevel } from './levels';
import { createPlayer, movePlayer } from './physics';
import { createDefaultProgress, starsForOil } from './progress';
import type { InputState } from './types';

const IDLE_INPUT: InputState = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
};

test('all 10 levels and survival arena load valid entities', () => {
  for (let lvl = 1; lvl <= LEVEL_COUNT; lvl++) {
    const loaded = loadLevel(lvl);
    assert.ok(loaded.platforms.length > 0, `level ${lvl} has platforms`);
    assert.ok(loaded.door.active, `level ${lvl} has active exit door`);
    assert.ok(loaded.drops.length > 0, `level ${lvl} has oil drops`);
    assert.equal(loaded.door.w, Math.round(30 * GAME_ART_SCALE));
    assert.equal(loaded.door.h, Math.round(48 * GAME_ART_SCALE));
  }
  const arena = loadLevel(0);
  assert.ok(arena.platforms.length > 0, 'survival arena has platforms');
  assert.equal(arena.door.active, false, 'survival arena has no exit door');
});

test('protagonist, enemies and exit use the coordinated smaller scale', () => {
  const player = createPlayer(100, 40);
  assert.equal(PLAYER_WIDTH, Math.round(28 * GAME_ART_SCALE));
  assert.equal(PLAYER_HEIGHT, Math.round(40 * GAME_ART_SCALE));
  assert.equal(player.w, PLAYER_WIDTH);
  assert.equal(player.h, PLAYER_HEIGHT);

  const crawler = createEnemy(1, 'crawler', 100, 40);
  const bat = createEnemy(2, 'bat', 100, 100);
  const ghost = createEnemy(3, 'ghost', 100, 140);
  assert.deepEqual([crawler.w, crawler.h], [24, 18]);
  assert.deepEqual([bat.w, bat.h], [21, 13]);
  assert.deepEqual([ghost.w, ghost.h], [21, 24]);
});

test('player jumps to expected 120px peak height and lands on ground', () => {
  const openFloor = [{ x: 0, y: 0, w: 800, h: 40 }];
  const p = createPlayer(100, 40);
  // Settle onto ground
  for (let i = 0; i < 5; i++) {
    movePlayer(p, openFloor, IDLE_INPUT);
  }
  assert.equal(p.onGround, true);

  const startY = p.y;
  const res = movePlayer(p, openFloor, {
    left: false,
    right: false,
    jumpHeld: true,
    jumpJustPressed: true,
  });
  assert.equal(res.jumped, true);
  assert.equal(p.vy, JUMP_SPEED - 0.6);

  let maxY = p.y;
  for (let i = 0; i < 45; i++) {
    movePlayer(p, openFloor, IDLE_INPUT);
    if (p.y > maxY) maxY = p.y;
  }
  // Peak height = v^2 / (2g) = 12^2 / 1.2 = 120px (discrete ticks ~114px)
  assert.ok(maxY - startY >= 110 && maxY - startY <= 122);
  assert.equal(p.onGround, true);
});

test('oil light radius scales from LIGHT_MIN_R to LIGHT_MAX_R', () => {
  assert.equal(oilLightRadius(0), LIGHT_MIN_R);
  assert.equal(oilLightRadius(OIL_MAX), LIGHT_MAX_R);
  assert.ok(oilLightRadius(50) > LIGHT_MIN_R && oilLightRadius(50) < LIGHT_MAX_R);
});

test('ghost freezes when player faces it even outside light radius', () => {
  const p = createPlayer(100, 40);
  p.facing = 1;
  const ghostRight = createEnemy(1, 'ghost', 500, 100);
  updateFreeze(ghostRight, p, 114, 62, 100);
  assert.equal(ghostRight.frozen, true);
  assert.equal(ghostRight.frozenFrames, 0, 'not inside light so frozenFrames stays 0');

  p.facing = -1;
  updateFreeze(ghostRight, p, 114, 62, 100);
  assert.equal(ghostRight.frozen, false);
});

test('survival mode dissolves enemy after DISSOLVE_FRAMES inside light', () => {
  const world = createGameWorld('survival', 0, () => 0.5);
  const progress = createDefaultProgress();
  const crawler = createEnemy(999, 'crawler', world.player.x + 50, world.player.y);
  world.enemies.push(crawler);

  for (let f = 0; f < DISSOLVE_FRAMES; f++) {
    world.oil = OIL_MAX; // keep lantern full so light keeps enemy frozen
    stepGameWorld(world, IDLE_INPUT, progress, () => 0.5);
  }
  assert.equal(
    world.enemies.some((e) => e.id === 999),
    false,
    'enemy dissolved after 240 frozen frames'
  );
});

test('enemy collision deducts oil and triggers knockback + flash', () => {
  const world = createGameWorld('levels', 1);
  const progress = createDefaultProgress();
  // Move existing enemies away and place one overlapping player
  world.enemies = [createEnemy(1, 'bat', world.player.x, world.player.y)];
  const oilBefore = world.oil;

  const events = stepGameWorld(world, IDLE_INPUT, progress);
  assert.equal(events.hitEnemy, true);
  assert.ok(world.oil < oilBefore - ENEMY_HIT_OIL + 1);
  assert.ok(world.flashFrames > 0);
  assert.ok(world.player.knockFrames > 0);
});

test('collecting oil drop refills oil and increments dropsGot', () => {
  const world = createGameWorld('levels', 1);
  const progress = createDefaultProgress();
  world.oil = 50;
  world.drops = [{ x: world.player.x + 10, y: world.player.y + 10, phase: 0, active: true }];

  const events = stepGameWorld(world, IDLE_INPUT, progress);
  assert.equal(events.oilPickedUp, 1);
  assert.equal(world.dropsGot, 1);
  assert.ok(Math.abs(world.oil - (50 + OIL_PICKUP - 0.055)) < 0.01);
});

test('reaching door in levels mode awards 1..3 stars by remaining oil', () => {
  assert.equal(starsForOil(0.65), 3);
  assert.equal(starsForOil(0.45), 2);
  assert.equal(starsForOil(0.15), 1);

  const world = createGameWorld('levels', 1);
  const progress = createDefaultProgress();
  world.player.x = world.door.x;
  world.player.y = world.door.y;
  const events = stepGameWorld(world, IDLE_INPUT, progress);
  assert.equal(world.won, true);
  assert.equal(events.finished?.kind, 'won');
  assert.equal(events.finished?.stars, 3);
});

test('empty oil triggers defeat and survivalDanger caps at 9', () => {
  assert.equal(survivalDanger(0), 0);
  assert.equal(survivalDanger(1200), 1);
  assert.equal(survivalDanger(15000), 9);

  const world = createGameWorld('levels', 1);
  const progress = createDefaultProgress();
  world.oil = 0;
  const events = stepGameWorld(world, IDLE_INPUT, progress);
  assert.equal(world.lost, true);
  assert.equal(events.finished?.kind, 'lost');
});
