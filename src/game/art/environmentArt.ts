import { FREEZE_FACTOR, WORLD_H, WORLD_W } from '../config';
import type { Door, OilDrop, Platform } from '../types';

function hash01(a: number, b: number): number {
  let h = ((a * 73856093) ^ (b * 19349663)) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177) >>> 0;
  h ^= h >>> 16;
  return (h & 1023) / 1023;
}

export interface EnvironmentCaches {
  farBg: HTMLCanvasElement;
  midBg: HTMLCanvasElement;
  fgFrame: HTMLCanvasElement;
}

function buildCrystalCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colorBase: string,
  colorHighlight: string
): void {
  const shards = [
    { dx: -8, dy: 0, w: 6, h: 16, tilt: -0.28 },
    { dx: -2, dy: 0, w: 8, h: 25, tilt: -0.06 },
    { dx: 5, dy: 0, w: 7, h: 19, tilt: 0.24 },
  ];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft crystal aura
  const aura = ctx.createRadialGradient(0, -10, 2, 0, -10, 28);
  aura.addColorStop(0, 'rgba(72, 222, 255, 0.34)');
  aura.addColorStop(1, 'rgba(30, 120, 210, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -10, 28, 0, Math.PI * 2);
  ctx.fill();

  for (const s of shards) {
    ctx.save();
    ctx.translate(s.dx, s.dy);
    ctx.rotate(s.tilt);
    ctx.fillStyle = colorBase;
    ctx.beginPath();
    ctx.moveTo(-s.w / 2, 0);
    ctx.lineTo(-s.w * 0.42, -s.h * 0.72);
    ctx.lineTo(0, -s.h);
    ctx.lineTo(s.w * 0.42, -s.h * 0.72);
    ctx.lineTo(s.w / 2, 0);
    ctx.closePath();
    ctx.fill();

    // Facet highlight
    ctx.fillStyle = colorHighlight;
    ctx.beginPath();
    ctx.moveTo(0, -s.h);
    ctx.lineTo(0, 0);
    ctx.lineTo(-s.w / 2, 0);
    ctx.lineTo(-s.w * 0.42, -s.h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const CANVAS_SCALE = 1.5;
const PARALLAX_PAD = 120;

function buildFarLayerCanvas(): HTMLCanvasElement {
  const w = WORLD_W + PARALLAX_PAD * 2;
  const c = document.createElement('canvas');
  c.width = w * CANVAS_SCALE;
  c.height = WORLD_H * CANVAS_SCALE;
  const ctx = c.getContext('2d')!;
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
  ctx.translate(PARALLAX_PAD, 0);

  // Rich midnight-blue cavern sky matching Reference Image 3
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#091326');
  sky.addColorStop(0.32, '#173154');
  sky.addColorStop(0.7, '#0f203a');
  sky.addColorStop(1, '#070d18');
  ctx.fillStyle = sky;
  ctx.fillRect(-PARALLAX_PAD, 0, w, WORLD_H);

  // Luminous full moon in upper-right cavern breach (unobstructed by title menu)
  const moonX = 590;
  const moonY = 86;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 240);
  moonHalo.addColorStop(0, 'rgba(205, 236, 255, 0.72)');
  moonHalo.addColorStop(0.32, 'rgba(104, 175, 242, 0.28)');
  moonHalo.addColorStop(1, 'rgba(15, 32, 62, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8f5ff';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(135, 175, 215, 0.28)';
  ctx.beginPath();
  ctx.arc(moonX - 12, moonY - 7, 9, 0, Math.PI * 2);
  ctx.arc(moonX + 13, moonY + 10, 7, 0, Math.PI * 2);
  ctx.fill();

  // Distant ruined gothic citadel & broken moonlit archway (placed beside moon, not covering it)
  ctx.fillStyle = '#0e182b';
  ctx.beginPath();
  ctx.moveTo(435, 225);
  ctx.lineTo(435, 140);
  ctx.lineTo(452, 140);
  ctx.lineTo(452, 118);
  ctx.lineTo(470, 100);
  ctx.lineTo(488, 118);
  ctx.lineTo(488, 154);
  ctx.lineTo(548, 154);
  ctx.lineTo(548, 108);
  ctx.lineTo(568, 108);
  ctx.lineTo(568, 86);
  ctx.lineTo(612, 86);
  ctx.lineTo(612, 114);
  ctx.lineTo(645, 114);
  ctx.lineTo(645, 146);
  ctx.lineTo(676, 146);
  ctx.lineTo(676, 225);
  ctx.closePath();
  ctx.fill();

  // Moon arch cutout in citadel silhouette
  ctx.fillStyle = '#a5d4ff';
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.arc(590, 126, 17, Math.PI, 0);
  ctx.lineTo(607, 162);
  ctx.lineTo(573, 162);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Tiny warm distant castle torch windows
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(468, 132, 3, 5);
  ctx.fillRect(554, 122, 3, 5);
  ctx.fillRect(628, 130, 3, 5);

  // Distant layered cavern ridges spanning full padded width
  ctx.fillStyle = '#0c182c';
  ctx.beginPath();
  ctx.moveTo(-PARALLAX_PAD, 310);
  ctx.lineTo(95, 225);
  ctx.lineTo(255, 270);
  ctx.lineTo(410, 195);
  ctx.lineTo(525, 230);
  ctx.lineTo(690, 185);
  ctx.lineTo(WORLD_W + PARALLAX_PAD, 245);
  ctx.lineTo(WORLD_W + PARALLAX_PAD, WORLD_H);
  ctx.lineTo(-PARALLAX_PAD, WORLD_H);
  ctx.closePath();
  ctx.fill();

  // Upper cavern arch framing the starry/moonlit opening
  ctx.fillStyle = '#070c17';
  ctx.beginPath();
  ctx.moveTo(-PARALLAX_PAD, 0);
  ctx.lineTo(WORLD_W + PARALLAX_PAD, 0);
  ctx.lineTo(WORLD_W + PARALLAX_PAD, 140);
  ctx.quadraticCurveTo(730, 88, 665, 48);
  ctx.quadraticCurveTo(585, 14, 485, 68);
  ctx.quadraticCurveTo(320, 132, 165, 102);
  ctx.quadraticCurveTo(60, 136, -PARALLAX_PAD, 178);
  ctx.closePath();
  ctx.fill();

  return c;
}

function buildMidLayerCanvas(): HTMLCanvasElement {
  const w = WORLD_W + PARALLAX_PAD * 2;
  const c = document.createElement('canvas');
  c.width = w * CANVAS_SCALE;
  c.height = WORLD_H * CANVAS_SCALE;
  const ctx = c.getContext('2d')!;
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
  ctx.translate(PARALLAX_PAD, 0);

  // Ancient stone viaduct bridge in the mid-distance
  const bridgeY = 334;
  ctx.fillStyle = '#162136';
  ctx.fillRect(250, bridgeY, 440, 14);
  for (let x = 256; x < 680; x += 18) {
    ctx.fillRect(x, bridgeY - 5, 9, 5);
  }
  for (let i = 0; i < 4; i++) {
    const px = 275 + i * 102;
    ctx.fillStyle = '#121b2d';
    ctx.fillRect(px, bridgeY + 14, 24, 250);
    ctx.beginPath();
    ctx.moveTo(px + 24, bridgeY + 14);
    ctx.lineTo(px + 102, bridgeY + 14);
    ctx.lineTo(px + 102, bridgeY + 62);
    ctx.arc(px + 63, bridgeY + 62, 39, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
  }

  // Far-edge framing stone pillars recessed at outer margins with subtle staggered masonry
  ctx.fillStyle = '#121826';
  ctx.fillRect(-PARALLAX_PAD, 110, PARALLAX_PAD + 8, 490);
  ctx.fillRect(WORLD_W - 8, 120, PARALLAX_PAD + 8, 480);
  ctx.fillStyle = '#182032';
  for (let y = 122; y < 580; y += 26) {
    const off = ((y / 26) % 2) * 18;
    ctx.fillRect(-PARALLAX_PAD + 8 + off, y, 36, 20);
    ctx.fillRect(WORLD_W - 6, y + 6, 36, 20);
  }
  ctx.strokeStyle = '#38302c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 248);
  ctx.lineTo(12, 240);
  ctx.moveTo(796, 263);
  ctx.lineTo(788, 255);
  ctx.stroke();

  // Tattered dark crimson banner hanging from upper stone arch
  ctx.fillStyle = '#691b23';
  ctx.beginPath();
  ctx.moveTo(212, 108);
  ctx.lineTo(240, 108);
  ctx.lineTo(240, 192);
  ctx.lineTo(226, 178);
  ctx.lineTo(212, 195);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b89252';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(226, 140, 6.5, 0, Math.PI * 2);
  ctx.stroke();

  // Hanging rusted iron chains
  ctx.strokeStyle = '#2d3445';
  ctx.lineWidth = 2;
  for (const cx of [185, 655, 682]) {
    ctx.beginPath();
    ctx.setLineDash([4, 3]);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, cx === 185 ? 175 : 130);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Glowing cyan crystal clusters
  buildCrystalCluster(ctx, 130, 520, 0.95, '#1989b5', '#7af4ff');
  buildCrystalCluster(ctx, 680, 480, 1.15, '#1989b5', '#7af4ff');
  buildCrystalCluster(ctx, 395, 334, 0.8, '#1989b5', '#7af4ff');

  return c;
}

function buildFgFrameCanvas(): HTMLCanvasElement {
  const w = WORLD_W + PARALLAX_PAD * 2;
  const c = document.createElement('canvas');
  c.width = w * CANVAS_SCALE;
  c.height = WORLD_H * CANVAS_SCALE;
  const ctx = c.getContext('2d')!;
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
  ctx.translate(PARALLAX_PAD, 0);

  // Dark stalactites & hanging vines along top ceiling edge
  ctx.fillStyle = '#070b14';
  for (let i = -2; i < 20; i++) {
    const x = i * 46 - 8;
    const len = 14 + hash01(i + 10, 41) * 26;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x + 14, len);
    ctx.closePath();
    ctx.fill();
  }

  // Hanging vine tendrils at upper corners
  ctx.strokeStyle = '#1b3020';
  ctx.lineWidth = 1.6;
  for (const vx of [22, 48, 76, 725, 756, 782]) {
    const vLen = 35 + hash01(vx, 19) * 55;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.quadraticCurveTo(vx + 6, vLen * 0.5, vx - 3, vLen);
    ctx.stroke();
  }

  // Subtle dark foreground cave foliage & mossy rocks at very bottom corners
  ctx.fillStyle = '#091410';
  for (const [fx, dir] of [[-4, 1], [WORLD_W + 4, -1]] as const) {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(fx, WORLD_H);
      ctx.quadraticCurveTo(
        fx + dir * (16 + i * 9),
        WORLD_H - (28 - i * 4),
        fx + dir * (34 + i * 10),
        WORLD_H - (14 - i * 2)
      );
      ctx.quadraticCurveTo(fx + dir * (16 + i * 5), WORLD_H - 6, fx, WORLD_H);
      ctx.fill();
    }
  }

  return c;
}

export function createEnvironmentCaches(): EnvironmentCaches {
  return {
    farBg: buildFarLayerCanvas(),
    midBg: buildMidLayerCanvas(),
    fgFrame: buildFgFrameCanvas(),
  };
}

function makeGlowSprite(r: number, g: number, b: number, maxAlpha: number): HTMLCanvasElement {
  const size = 96;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${maxAlpha})`);
  grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${(maxAlpha * 0.35).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function makeDarknessMaskSprite(): HTMLCanvasElement {
  const size = 256;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(5, 10, 22, 0.00)');
  grad.addColorStop(0.45, 'rgba(5, 10, 22, 0.08)');
  grad.addColorStop(0.8, 'rgba(6, 12, 26, 0.58)');
  grad.addColorStop(1.0, 'rgba(6, 12, 26, 1.00)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function makeFogStrip(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 90;
  const ctx = c.getContext('2d')!;
  const fogGrad = ctx.createLinearGradient(0, 0, 0, 90);
  fogGrad.addColorStop(0, 'rgba(110, 175, 225, 0)');
  fogGrad.addColorStop(1, 'rgba(85, 145, 205, 0.20)');
  ctx.fillStyle = fogGrad;
  ctx.fillRect(0, 0, 16, 90);
  return c;
}

function makeWaterfallStrip(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 56;
  c.height = 355;
  const ctx = c.getContext('2d')!;
  const wfGrad = ctx.createLinearGradient(0, 0, 0, 355);
  wfGrad.addColorStop(0.0, 'rgba(155, 222, 255, 0)');
  wfGrad.addColorStop(0.08, 'rgba(165, 228, 255, 0.46)');
  wfGrad.addColorStop(0.5, 'rgba(105, 192, 255, 0.36)');
  wfGrad.addColorStop(1.0, 'rgba(170, 232, 255, 0.08)');
  ctx.fillStyle = wfGrad;
  ctx.beginPath();
  ctx.roundRect(8, 0, 40, 355, [18, 18, 0, 0]);
  ctx.fill();
  // Soft feathered side spray
  ctx.fillStyle = 'rgba(145, 215, 255, 0.13)';
  ctx.beginPath();
  ctx.roundRect(2, 14, 52, 336, [20, 20, 0, 0]);
  ctx.fill();
  return c;
}

let cachedAmberGlow: HTMLCanvasElement | null = null;
let cachedWarmGlow: HTMLCanvasElement | null = null;
let cachedCyanGlow: HTMLCanvasElement | null = null;
let cachedDarknessMask: HTMLCanvasElement | null = null;
let cachedFogStrip: HTMLCanvasElement | null = null;
let cachedWaterfallStrip: HTMLCanvasElement | null = null;

function getAmberGlow(): HTMLCanvasElement {
  if (!cachedAmberGlow) cachedAmberGlow = makeGlowSprite(255, 185, 70, 0.55);
  return cachedAmberGlow;
}

function getWarmGlow(): HTMLCanvasElement {
  if (!cachedWarmGlow) cachedWarmGlow = makeGlowSprite(255, 165, 50, 0.34);
  return cachedWarmGlow;
}

function getCyanGlow(): HTMLCanvasElement {
  if (!cachedCyanGlow) cachedCyanGlow = makeGlowSprite(75, 225, 255, 0.34);
  return cachedCyanGlow;
}

function getDarknessMask(): HTMLCanvasElement {
  if (!cachedDarknessMask) cachedDarknessMask = makeDarknessMaskSprite();
  return cachedDarknessMask;
}

function getFogStrip(): HTMLCanvasElement {
  if (!cachedFogStrip) cachedFogStrip = makeFogStrip();
  return cachedFogStrip;
}

function getWaterfallStrip(): HTMLCanvasElement {
  if (!cachedWaterfallStrip) cachedWaterfallStrip = makeWaterfallStrip();
  return cachedWaterfallStrip;
}

function clampParallax(shift: number): number {
  return Math.max(-PARALLAX_PAD + 8, Math.min(PARALLAX_PAD - 8, shift));
}

export function drawLayeredBackground(
  ctx: CanvasRenderingContext2D,
  caches: EnvironmentCaches,
  cameraShiftX: number,
  timeSec: number
): void {
  // Always start with an opaque deep base so no border pixel ever accumulates alpha
  ctx.fillStyle = '#070d18';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const farOffset = clampParallax(-cameraShiftX * 0.1);
  const midOffset = clampParallax(-cameraShiftX * 0.22);

  // Layer 1: Far Background (Moonlit Citadel & Cavern Ridges)
  ctx.drawImage(
    caches.farBg,
    -PARALLAX_PAD + farOffset,
    0,
    WORLD_W + PARALLAX_PAD * 2,
    WORLD_H
  );

  // Animated cascading moonlit waterfall emerging from cliff spillway
  const wfX = 480 + clampParallax(-cameraShiftX * 0.16) - 28;
  const wfTop = 212;
  const wfBottom = 565;
  ctx.drawImage(getWaterfallStrip(), wfX, wfTop);

  // Shimmering waterfall foam streaks & mist pool at viaduct and base
  ctx.fillStyle = 'rgba(215, 245, 255, 0.42)';
  for (let i = 0; i < 7; i++) {
    const sx = wfX + 10 + i * 5.5;
    const offset = (timeSec * 92 + i * 43) % (wfBottom - wfTop - 32);
    ctx.fillRect(sx, wfTop + offset, 2, 24);
  }
  ctx.fillStyle = 'rgba(155, 225, 255, 0.16)';
  ctx.beginPath();
  ctx.ellipse(wfX + 28, 336, 36, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(wfX + 28, 560, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layer 2: Background Ruined Viaduct, Banners & Crystals
  ctx.drawImage(
    caches.midBg,
    -PARALLAX_PAD + midOffset,
    0,
    WORLD_W + PARALLAX_PAD * 2,
    WORLD_H
  );

  // Wall sconces at far left/right stone columns
  const warmImg = getWarmGlow();
  const sconces = [
    { x: 18 + midOffset, y: 240 },
    { x: 782 + midOffset, y: 255 },
  ];
  for (const s of sconces) {
    const flick = 0.85 + Math.sin(timeSec * 11 + s.x) * 0.15;
    const r = 46 * flick;
    ctx.drawImage(warmImg, s.x - r, s.y - r, r * 2, r * 2);
    ctx.fillStyle = '#ffd269';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}


// Cinematic atmosphere helpers: deterministic, cached overlays keep the Canvas2D
// renderer visually rich without introducing per-frame allocations.
function drawCaveStalactiteDetails(ctx: CanvasRenderingContext2D, timeSec: number): void {
  ctx.save();
  const gradient = ctx.createLinearGradient(0, 0, 0, 92);
  gradient.addColorStop(0, 'rgba(5, 9, 18, 0.98)');
  gradient.addColorStop(0.72, 'rgba(16, 27, 39, 0.92)');
  gradient.addColorStop(1, 'rgba(48, 65, 78, 0.08)');
  ctx.fillStyle = gradient;
  for (let i = 0; i < 18; i++) {
    const x = i * 48 - 12;
    const len = 24 + hash01(i + 71, 13) * 58;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 34, 0);
    ctx.lineTo(x + 17, len);
    ctx.closePath();
    ctx.fill();
  }
  // Tiny cool highlights give the rock edges readable depth.
  ctx.strokeStyle = 'rgba(112, 164, 190, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 10; i++) {
    const x = 18 + i * 83;
    const len = 26 + hash01(i, 99) * 38;
    ctx.beginPath();
    ctx.moveTo(x, 2);
    ctx.lineTo(x + 8, len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayeredMist(ctx: CanvasRenderingContext2D, timeSec: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    const y = 390 + i * 74 + Math.sin(timeSec * 0.22 + i * 1.7) * 8;
    const x = ((timeSec * (7 + i * 3) + i * 263) % (WORLD_W + 260)) - 130;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 190 + i * 24);
    grad.addColorStop(0, i === 1 ? 'rgba(93, 157, 194, 0.075)' : 'rgba(111, 169, 194, 0.055)');
    grad.addColorStop(1, 'rgba(75, 130, 170, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 210, y - 65, 420, 130);
  }
  ctx.restore();
}

function drawLanternAtmosphere(ctx: CanvasRenderingContext2D, timeSec: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const flicker = 0.94 + Math.sin(timeSec * 8.4) * 0.025 + Math.sin(timeSec * 13.1) * 0.018;
  const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 155);
  glow.addColorStop(0, `rgba(255, 188, 88, ${0.22 * flicker})`);
  glow.addColorStop(0.28, `rgba(255, 151, 55, ${0.10 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 126, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 155, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Subtle animated glints are deliberately decorative: they never affect collisions,
// platform geometry, enemy visibility rules, or simulation state.
function drawCrystalGlints(ctx: CanvasRenderingContext2D, timeSec: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 8; i++) {
    const x = 75 + ((i * 97) % 660);
    const y = 300 + ((i * 47) % 265);
    const pulse = 0.18 + (0.5 + 0.5 * Math.sin(timeSec * 1.7 + i * 2.1)) * 0.32;
    ctx.fillStyle = `rgba(151, 232, 255, ${pulse.toFixed(3)})`;
    ctx.fillRect(x, y, 1.4, 7 + pulse * 9);
    ctx.fillRect(x - 3, y + 3, 7, 1.2);
  }
  ctx.restore();
}

export function drawAmbientWorldGlows(
  ctx: CanvasRenderingContext2D,
  cameraShiftX: number,
  timeSec: number
): void {
  const midOffset = clampParallax(-cameraShiftX * 0.22);
  const cyanImg = getCyanGlow();
  const pulse = 0.92 + Math.sin(timeSec * 2.2) * 0.08;
  const crystals = [
    { x: 130 + midOffset, y: 505, r: 44 * pulse },
    { x: 680 + midOffset, y: 465, r: 54 * pulse },
    { x: 395 + midOffset, y: 320, r: 38 * pulse },
  ];
  for (const c of crystals) {
    ctx.drawImage(cyanImg, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
  }
}

const platformLayerCache = new WeakMap<readonly Platform[], HTMLCanvasElement>();

function drawMushroom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  capColor: string,
  glowColor: string
): void {
  const glow = ctx.createRadialGradient(x, y - h, 1, x, y - h, h * 2.2);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - h, h * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c8c2b8';
  ctx.fillRect(x - 1, y - h, 2, h);
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.arc(x, y - h, h * 0.65, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
}


function drawUndersideGem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: { edge: string; deep: string; mid: string; light: string; glint: string }
): void {
  // Small gemstone aura, baked into the static platform layer.
  const aura = ctx.createRadialGradient(x, y + height * 0.46, 1, x, y + height * 0.46, height * 0.9);
  aura.addColorStop(0, palette.light === '#8ef4ff' ? 'rgba(54, 212, 233, 0.24)' : 'rgba(163, 112, 255, 0.20)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(x, y + height * 0.45, width * 1.35, height * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark cut edge makes the crystal read as a hard, faceted mineral.
  ctx.fillStyle = palette.edge;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.5, y);
  ctx.lineTo(x - width * 0.38, y + height * 0.27);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x + width * 0.42, y + height * 0.27);
  ctx.lineTo(x + width * 0.5, y);
  ctx.closePath();
  ctx.fill();

  // Main jewel body and two sharply separated facets.
  ctx.fillStyle = palette.mid;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.42, y + 1);
  ctx.lineTo(x - width * 0.22, y + height * 0.25);
  ctx.lineTo(x, y + height * 0.88);
  ctx.lineTo(x + width * 0.02, y + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.deep;
  ctx.beginPath();
  ctx.moveTo(x + width * 0.02, y + 1);
  ctx.lineTo(x, y + height * 0.88);
  ctx.lineTo(x + width * 0.42, y + height * 0.27);
  ctx.lineTo(x + width * 0.5, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.light;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.34, y + 1);
  ctx.lineTo(x - width * 0.17, y + height * 0.23);
  ctx.lineTo(x - width * 0.03, y + height * 0.39);
  ctx.lineTo(x - width * 0.08, y + height * 0.04);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = palette.glint;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.28, y + 2);
  ctx.lineTo(x - width * 0.1, y + height * 0.34);
  ctx.stroke();
}

function drawPlatformUndersideCrystals(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  cy: number
): void {
  // Decorative only: these shapes are drawn on the cached art layer and never
  // participate in platform collision, movement, or jump calculations.
  const seed = Math.floor(Math.abs(p.x * 13 + p.y * 7 + p.w * 3));
  if (p.w < 92 || p.h > 28 || cy + p.h > WORLD_H - 34 || seed % 3 === 1) return;

  const center = p.x + 25 + hash01(seed, 41) * Math.max(1, p.w - 50);
  const palettes = [
    { edge: '#073549', deep: '#08728d', mid: '#159eb5', light: '#8ef4ff', glint: 'rgba(223, 255, 255, 0.92)' },
    { edge: '#281d49', deep: '#543b8a', mid: '#8561c4', light: '#d5b2ff', glint: 'rgba(246, 229, 255, 0.92)' },
    { edge: '#4a2b1b', deep: '#8e4928', mid: '#c27639', light: '#ffd18a', glint: 'rgba(255, 240, 197, 0.92)' },
  ] as const;
  const palette = palettes[seed % palettes.length];

  const offsets = [-13, 0, 14];
  for (let i = 0; i < offsets.length; i++) {
    const x = center + offsets[i];
    const h = 9 + hash01(seed + i * 11, 73) * 12;
    const w = 5.5 + hash01(seed + i * 17, 97) * 3.5;
    drawUndersideGem(ctx, x, cy + p.h - 0.5, w, h, palette);
  }

  // A few tiny mineral chips tie the hanging gems into the stone.
  ctx.fillStyle = palette.glint;
  ctx.globalAlpha = 0.48;
  ctx.fillRect(center - 18, cy + p.h + 1, 1.2, 2.2);
  ctx.fillRect(center + 18, cy + p.h + 2, 1, 1.8);
  ctx.globalAlpha = 1;
}

function buildPlatformLayerCanvas(platforms: readonly Platform[]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = WORLD_W * CANVAS_SCALE;
  c.height = WORLD_H * CANVAS_SCALE;
  const ctx = c.getContext('2d')!;
  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);

  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const cy = WORLD_H - (p.y + p.h);

    // Chiseled dark stone body
    const stoneGrad = ctx.createLinearGradient(p.x, cy, p.x, cy + p.h);
    stoneGrad.addColorStop(0, '#2a2f3d');
    stoneGrad.addColorStop(0.35, '#1d212c');
    stoneGrad.addColorStop(1, '#11141c');
    ctx.fillStyle = stoneGrad;
    ctx.fillRect(p.x, cy, p.w, p.h);

    // Ashlar stone block courses & mortar lines
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.72)';
    ctx.lineWidth = 1;
    const rowH = 14;
    let row = 0;
    for (let y = cy + rowH; y < cy + p.h; y += rowH, row++) {
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.w, y);
      ctx.stroke();
    }
    row = 0;
    for (let y = cy; y < cy + p.h; y += rowH, row++) {
      const y2 = Math.min(cy + p.h, y + rowH);
      const offset = (row % 2) * 14;
      for (let x = p.x + 14 + offset; x < p.x + p.w - 4; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y2);
        ctx.stroke();
      }
    }

    // Beveled stone top highlight
    ctx.fillStyle = 'rgba(130, 165, 195, 0.2)';
    ctx.fillRect(p.x, cy + 3, p.w, 2);

    // Lush dark-fantasy moss cap & hanging tendrils
    ctx.fillStyle = '#254f34';
    ctx.fillRect(p.x, cy, p.w, 4);
    ctx.fillStyle = '#3b7a4e';
    ctx.fillRect(p.x, cy, p.w, 2);

    ctx.fillStyle = '#21472e';
    for (let x = p.x + 4; x < p.x + p.w - 6; x += 12) {
      const tuft = 3 + ((Math.floor(x) * 7) % 8);
      ctx.fillRect(x, cy + 4, 3, Math.min(tuft, Math.max(2, p.h - 4)));
    }

    // Hanging root tendrils beneath thin ledges
    if (p.h <= 22) {
      ctx.strokeStyle = '#182b1e';
      ctx.lineWidth = 1.2;
      for (let x = p.x + 10; x < p.x + p.w - 10; x += 26) {
        const len = 6 + hash01(Math.floor(x), Math.floor(p.y)) * 12;
        ctx.beginPath();
        ctx.moveTo(x, cy + p.h);
        ctx.quadraticCurveTo(x + 2, cy + p.h + len * 0.5, x - 1, cy + p.h + len);
        ctx.stroke();
      }
    }

    // Subtle decorative glowing cave mushrooms on wide stone ledges
    if (p.w >= 120) {
      const seed = Math.floor(p.x + p.y);
      if (seed % 3 === 0) {
        drawMushroom(
          ctx,
          p.x + 18,
          cy,
          6,
          '#ff8b42',
          'rgba(255, 145, 70, 0.35)'
        );
      } else if (seed % 3 === 1) {
        drawMushroom(
          ctx,
          p.x + p.w - 22,
          cy,
          7,
          '#9e6eff',
          'rgba(158, 110, 255, 0.35)'
        );
      }
    }

    // Fine stone grain and mineral flecks (deterministic so the texture never shimmers).
    for (let k = 0; k < Math.floor(p.w / 9); k++) {
      const fx = p.x + 5 + hash01(Math.floor(p.x) + k, Math.floor(p.y) + 31) * Math.max(1, p.w - 10);
      const fy = cy + 7 + hash01(Math.floor(p.x) + k + 17, Math.floor(p.y) + 53) * Math.max(1, p.h - 10);
      const alpha = 0.035 + hash01(k + 8, Math.floor(p.y) + 77) * 0.07;
      ctx.fillStyle = `rgba(174, 194, 205, ${alpha.toFixed(3)})`;
      ctx.fillRect(fx, fy, 1 + hash01(k, 91) * 1.4, 1);
    }

    // Small naturally fractured seams across the stone face.
    if (p.h >= 16 && p.w >= 70) {
      for (let k = 0; k < 2; k++) {
        const cx = p.x + 18 + hash01(Math.floor(p.x) + k, Math.floor(p.y) + 121) * Math.max(2, p.w - 36);
        const crackY = cy + 7 + hash01(k + 3, Math.floor(p.y) + 143) * Math.max(2, p.h - 12);
        ctx.strokeStyle = 'rgba(3, 7, 13, 0.46)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(cx, crackY);
        ctx.lineTo(cx + 2.5, crackY + 2.3);
        ctx.lineTo(cx + 1.1, crackY + 4.2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(154, 185, 199, 0.12)';
        ctx.beginPath();
        ctx.moveTo(cx + 1, crackY);
        ctx.lineTo(cx + 3.4, crackY + 2.1);
        ctx.stroke();
      }
    }

    // Damp upper-face sheen catches the cavern's cold ambient light.
    const wetSheen = ctx.createLinearGradient(p.x, cy + 5, p.x, cy + Math.max(8, p.h * 0.52));
    wetSheen.addColorStop(0, 'rgba(113, 177, 207, 0.10)');
    wetSheen.addColorStop(1, 'rgba(70, 116, 148, 0)');
    ctx.fillStyle = wetSheen;
    ctx.fillRect(p.x + 3, cy + 5, Math.max(0, p.w - 6), Math.max(2, p.h * 0.48));

    // Dark side rim shadows
    ctx.fillStyle = 'rgba(0, 0, 8, 0.45)';
    ctx.fillRect(p.x, cy, 2, p.h);
    ctx.fillRect(p.x + p.w - 2, cy, 2, p.h);

    // Jewelled mineral formations hang below selected ledges for a richer cave silhouette.
    drawPlatformUndersideCrystals(ctx, p, cy);
  }
  return c;
}

export function drawGothicPlatforms(
  ctx: CanvasRenderingContext2D,
  platforms: readonly Platform[],
  _timeSec: number
): void {
  let cached = platformLayerCache.get(platforms);
  if (!cached) {
    cached = buildPlatformLayerCanvas(platforms);
    platformLayerCache.set(platforms, cached);
  }
  ctx.drawImage(cached, 0, 0, WORLD_W, WORLD_H);
}

export function drawGothicExitDoor(
  ctx: CanvasRenderingContext2D,
  door: Door,
  timeSec: number
): void {
  if (!door.active) return;
  const cy = WORLD_H - (door.y + door.h);

  // Stone archway frame
  ctx.fillStyle = '#2e2a2c';
  ctx.beginPath();
  ctx.roundRect(door.x - 6, cy - 8, door.w + 12, door.h + 8, [16, 16, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#524b4d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm glowing archway doorway
  ctx.fillStyle = '#e68c24';
  ctx.beginPath();
  ctx.roundRect(door.x, cy, door.w, door.h, [13, 13, 0, 0]);
  ctx.fill();

  // Inner bright hearth core
  const pulse = 0.85 + Math.sin(timeSec * 3.2) * 0.15;
  ctx.fillStyle = `rgba(255, 244, 198, ${(0.82 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.roundRect(door.x + 6, cy + 7, door.w - 12, door.h - 10, [9, 9, 0, 0]);
  ctx.fill();
}

export function drawExitDoorGlow(
  ctx: CanvasRenderingContext2D,
  door: Door,
  timeSec: number
): void {
  if (!door.active) return;
  const cx = door.x + door.w / 2;
  const cy = WORLD_H - (door.y + door.h / 2);
  const r = 78 + Math.sin(timeSec * 3.4) * 5;

  ctx.drawImage(getWarmGlow(), cx - r, cy - r, r * 2, r * 2);
}

export function drawOilFlasks(
  ctx: CanvasRenderingContext2D,
  drops: readonly OilDrop[],
  lx: number,
  ly: number,
  lr: number,
  hideInDark: boolean
): void {
  const seeR = Math.max(60, lr * 0.8);
  const seeR2 = seeR * seeR;
  const glowImg = getAmberGlow();

  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    if (!d.active) continue;
    const wy = d.y + Math.sin(d.phase) * 3.0;
    const dx = d.x - lx;
    const dy = wy - ly;
    if (hideInDark && dx * dx + dy * dy > seeR2) continue;

    const cx = d.x;
    const cy = WORLD_H - wy;

    ctx.drawImage(glowImg, cx - 16, cy - 16, 32, 32);

    // Oil drop / glass vial shape
    ctx.fillStyle = '#ff981a';
    ctx.strokeStyle = '#29170c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.quadraticCurveTo(cx + 7, cy - 1, cx + 6, cy + 4);
    ctx.arc(cx, cy + 4, 6, 0, Math.PI);
    ctx.quadraticCurveTo(cx - 7, cy - 1, cx, cy - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular liquid highlight
    ctx.fillStyle = '#ffebb0';
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 2, 1.8, 3.2, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawAtmosphericLighting(
  ctx: CanvasRenderingContext2D,
  caches: EnvironmentCaches,
  cameraShiftX: number,
  lx: number,
  ly: number,
  r: number,
  timeSec: number,
  options: { isSurvival: boolean; atmosphericFx: boolean }
): void {
  const cx = lx;
  const cy = WORLD_H - ly;
  const flickerR = r + Math.sin(timeSec * 8.5) * 1.8;

  // Foreground ceiling stalactites & framing vines (Layer 4)
  const fgOffset = clampParallax(-cameraShiftX * 0.35);
  ctx.drawImage(
    caches.fgFrame,
    -PARALLAX_PAD + fgOffset,
    0,
    WORLD_W + PARALLAX_PAD * 2,
    WORLD_H
  );

  // Subtle volumetric moonlight shafts & floor mist (Layer 5)
  if (options.atmosphericFx) {
    ctx.fillStyle = 'rgba(130, 198, 255, 0.06)';
    ctx.beginPath();
    ctx.moveTo(555, 76);
    ctx.lineTo(640, 76);
    ctx.lineTo(445, 535);
    ctx.lineTo(285, 535);
    ctx.closePath();
    ctx.fill();

    // Soft drifting floor fog
    const fogShift = Math.sin(timeSec * 0.5) * 18;
    ctx.drawImage(getFogStrip(), fogShift - 20, WORLD_H - 90, WORLD_W + 40, 90);

    // Multiple shallow mist layers create depth without obscuring gameplay silhouettes.
    drawLayeredMist(ctx, timeSec);
    drawCrystalGlints(ctx, timeSec);
  }

  // Fast pre-baked darkness vignette + 4 solid edge rectangles (zero per-frame radial gradients)
  const outerShadowAlpha = options.isSurvival ? 0.79 : 0.64;
  const x1 = cx - flickerR;
  const y1 = cy - flickerR;
  const boxSize = flickerR * 2;

  ctx.save();
  ctx.globalAlpha = outerShadowAlpha;
  ctx.drawImage(getDarknessMask(), x1, y1, boxSize, boxSize);

  ctx.fillStyle = 'rgb(3, 6, 15)';
  // Top band
  if (y1 > -20) ctx.fillRect(-40, -40, WORLD_W + 80, y1 + 40);
  // Bottom band
  if (y1 + boxSize < WORLD_H + 20) {
    ctx.fillRect(-40, y1 + boxSize, WORLD_W + 80, WORLD_H + 40 - (y1 + boxSize));
  }
  // Left band
  if (x1 > -20) ctx.fillRect(-40, y1, x1 + 40, boxSize);
  // Right band
  if (x1 + boxSize < WORLD_W + 20) {
    ctx.fillRect(x1 + boxSize, y1, WORLD_W + 40 - (x1 + boxSize), boxSize);
  }
  ctx.restore();

  // Ambient cyan crystal glows piercing the cavern shadow
  drawAmbientWorldGlows(ctx, cameraShiftX, timeSec);

  // Subtle golden freeze-radius indicator
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 195, 92, 0.14)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(cx, cy, flickerR * FREEZE_FACTOR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Warm lantern glow illuminating nearby surfaces (cached sprite).
  const warmR = flickerR * 0.88;
  ctx.drawImage(getWarmGlow(), cx - warmR, cy - warmR, warmR * 2, warmR * 2);

  // Additional soft amber spill makes the lantern feel like a real light source.
  ctx.save();
  ctx.translate(cx, cy);
  drawLanternAtmosphere(ctx, timeSec);
  ctx.restore();
}
