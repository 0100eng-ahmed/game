import { FLASH_FRAMES, WORLD_H, WORLD_W } from './config';
import { getLightCenter, oilLightRadius, type GameWorld } from './engine';
import type { ParticlePool } from './particles';
import { drawAllEnemies, drawEnemyGlowingEyes } from './art/enemyArt';
import {
  CANVAS_SCALE,
  createEnvironmentCaches,
  drawAtmosphericLighting,
  drawExitDoorGlow,
  drawGothicExitDoor,
  drawGothicPlatforms,
  drawLayeredBackground,
  drawOilFlasks,
  type EnvironmentCaches,
} from './art/environmentArt';
import { drawProtagonist } from './art/protagonistArt';

export interface RendererAssets {
  env: EnvironmentCaches;
}

export function loadRendererAssets(): RendererAssets {
  return {
    env: createEnvironmentCaches(),
  };
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  assets: RendererAssets,
  particles: ParticlePool,
  timeSec: number,
  options: { screenShake: boolean; atmosphericFx: boolean }
): void {
  ctx.save();
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE); // Crisp 1200x900 HD over 800x600 world coords

  // Trauma-squared screen shake
  if (options.screenShake && world.trauma > 0) {
    const shake = world.trauma * world.trauma * 7.5;
    const sx = (Math.random() * 2 - 1) * shake;
    const sy = (Math.random() * 2 - 1) * shake;
    ctx.translate(sx, sy);
  }

  const { lx, ly } = getLightCenter(world.player);
  const lr = oilLightRadius(world.oil);
  const cameraShiftX = lx - WORLD_W / 2;

  // Layers 1 & 2: Far & Midground Parallax Cavern Scenery
  drawLayeredBackground(ctx, assets.env, cameraShiftX, timeSec);

  // Layer 3: Gameplay Stone Platforms, Exit Door & Oil Flasks
  drawGothicPlatforms(ctx, world.platforms, timeSec);
  drawGothicExitDoor(ctx, world.door, timeSec);
  drawOilFlasks(ctx, world.drops, lx, ly, lr, world.mode === 'survival');

  // Enemies (bodies hidden behind darkness mask)
  drawAllEnemies(ctx, world.enemies, timeSec, world.mode === 'survival');

  // Protagonist (flickers smoothly during invulnerability, white flash on hit)
  const blink =
    world.invulnFrames > 0 && Math.floor(world.invulnFrames / 5) % 2 === 0;
  if (!blink || world.lost) {
    const whiteFlash = world.flashFrames > FLASH_FRAMES - 4;
    drawProtagonist(ctx, world.player, timeSec, {
      isHurt: world.flashFrames > 0,
      isDead: world.lost,
      whiteFlash,
      lanternLevel: world.oil / 100,
    });
  }

  if (options.atmosphericFx) {
    particles.draw(ctx);
  }

  // Environmental highlights stay behind the fog so they do not reveal distant objects.
  drawExitDoorGlow(ctx, world.door, timeSec);

  // Layers 4 & 5: foreground framing, atmosphere and lantern fog-of-war.
  drawAtmosphericLighting(
    ctx,
    assets.env,
    cameraShiftX,
    lx,
    ly,
    lr,
    timeSec,
    { atmosphericFx: options.atmosphericFx }
  );

  // Only the eyes pierce the fog: enemy silhouettes remain hidden until lit.
  drawEnemyGlowingEyes(ctx, world.enemies);

  // Red damage flash vignette
  if (world.flashFrames > 0) {
    const alpha = (0.42 * world.flashFrames) / FLASH_FRAMES;
    ctx.fillStyle = `rgba(215, 22, 22, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  ctx.restore();
}

export function renderTitleBackdrop(
  ctx: CanvasRenderingContext2D,
  previewWorld: GameWorld,
  assets: RendererAssets,
  timeSec: number,
  atmosphericFx: boolean
): void {
  ctx.save();
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);

  const { lx, ly } = getLightCenter(previewWorld.player);
  const cameraShiftX = lx - WORLD_W / 2;

  drawLayeredBackground(ctx, assets.env, cameraShiftX, timeSec);
  drawGothicPlatforms(ctx, previewWorld.platforms, timeSec);
  drawGothicExitDoor(ctx, previewWorld.door, timeSec);
  drawOilFlasks(ctx, previewWorld.drops, lx, ly, 320, false);
  drawAllEnemies(ctx, previewWorld.enemies, timeSec, false);

  drawProtagonist(ctx, previewWorld.player, timeSec, {
    isHurt: false,
    isDead: false,
    whiteFlash: false,
    lanternLevel: 0.9,
    overrideAnim: 'idle',
  });

  drawExitDoorGlow(ctx, previewWorld.door, timeSec);
  drawAtmosphericLighting(
    ctx,
    assets.env,
    cameraShiftX,
    lx,
    ly,
    245,
    timeSec,
    { atmosphericFx }
  );
  // Let only the enemy eyes remain visible beyond the illuminated area.
  drawEnemyGlowingEyes(ctx, previewWorld.enemies);

  ctx.restore();
}
