import { DISSOLVE_FRAMES, WORLD_H } from '../config';
import type { Enemy } from '../types';

function makeRadialSprite(r: number, g: number, b: number, maxAlpha: number): HTMLCanvasElement {
  const size = 48;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(half, half, 0.5, half, half, half);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${maxAlpha})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

let cachedRedHalo: HTMLCanvasElement | null = null;
let cachedCyanHalo: HTMLCanvasElement | null = null;
let cachedGhostAura: HTMLCanvasElement | null = null;

function getRedHalo(): HTMLCanvasElement {
  if (!cachedRedHalo) cachedRedHalo = makeRadialSprite(255, 35, 35, 0.6);
  return cachedRedHalo;
}

function getCyanHalo(): HTMLCanvasElement {
  if (!cachedCyanHalo) cachedCyanHalo = makeRadialSprite(70, 235, 255, 0.65);
  return cachedCyanHalo;
}

function getGhostAura(): HTMLCanvasElement {
  if (!cachedGhostAura) cachedGhostAura = makeRadialSprite(90, 232, 255, 0.24);
  return cachedGhostAura;
}

function drawGlowingEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  coreColor: string,
  isCyan: boolean
): void {
  const haloR = r * 3.4;
  ctx.drawImage(isCyan ? getCyanHalo() : getRedHalo(), x - haloR, y - haloR, haloR * 2, haloR * 2);

  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCaveBat(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  timeSec: number
): void {
  const cx = e.x + e.w / 2;
  const cy = WORLD_H - (e.y + e.h / 2);
  const flap = e.frozen ? 0.35 : Math.sin(e.phase * 3.2);

  ctx.save();
  ctx.translate(cx, cy);
  if (!e.frozen) {
    ctx.translate(0, Math.sin(timeSec * 6 + e.id) * 1.4);
  }
  ctx.scale(e.dir, 1);

  const furMain = e.frozen ? '#596378' : '#251e24';
  const furLight = e.frozen ? '#7e8ba3' : '#40343d';
  const wingMembrane = e.frozen ? '#465063' : '#572228';
  const wingBone = e.frozen ? '#6d788f' : '#291a1f';

  // Left & Right articulated webbed wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const tipY = -10 * flap - 2;
    const midY = -6 * flap - 1;

    ctx.fillStyle = wingMembrane;
    ctx.beginPath();
    ctx.moveTo(3, -1);
    ctx.quadraticCurveTo(10, midY - 6, 18, tipY);
    ctx.quadraticCurveTo(15, tipY + 7, 13, 6);
    ctx.quadraticCurveTo(9, 4, 7, 6);
    ctx.quadraticCurveTo(5, 3, 3, 4);
    ctx.closePath();
    ctx.fill();

    // Thin translucent membrane striations and warmer edge tint.
    ctx.strokeStyle = e.frozen ? 'rgba(180, 204, 226, 0.26)' : 'rgba(214, 105, 91, 0.34)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.quadraticCurveTo(10, midY + 1, 17, tipY + 2);
    ctx.moveTo(5, 2);
    ctx.quadraticCurveTo(9, 5, 12, 6);
    ctx.stroke();

    // Ribbed wing bones
    ctx.strokeStyle = wingBone;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(3, -1);
    ctx.lineTo(10, midY - 3);
    ctx.lineTo(18, tipY);
    ctx.moveTo(10, midY - 3);
    ctx.lineTo(13, 6);
    ctx.moveTo(10, midY - 3);
    ctx.lineTo(7, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Furred body & head
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.ellipse(0, 1, 5.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(0.5, 0.5, 3.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle layered fur strokes catch the cool cavern rim light.
  ctx.strokeStyle = e.frozen ? 'rgba(211, 221, 238, 0.38)' : 'rgba(173, 143, 151, 0.32)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-3.1, -1.8);
  ctx.lineTo(-1.8, 0.1);
  ctx.moveTo(0.2, -3.2);
  ctx.lineTo(1.4, -1.1);
  ctx.moveTo(2.0, 0.2);
  ctx.lineTo(2.7, 2.2);
  ctx.stroke();

  // Pointed tufted bat ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.moveTo(side * 2, -4);
    ctx.lineTo(side * 5.2, -10.5);
    ctx.lineTo(side * 5.6, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = e.frozen ? '#6d788f' : '#6e2c34';
    ctx.beginPath();
    ctx.moveTo(side * 2.8, -4.5);
    ctx.lineTo(side * 4.7, -8.8);
    ctx.lineTo(side * 4.8, -4);
    ctx.closePath();
    ctx.fill();
  }

  // Tiny fangs when unfrozen
  if (!e.frozen) {
    ctx.fillStyle = '#e8dfd8';
    ctx.fillRect(-2.2, 2.2, 1.2, 2.0);
    ctx.fillRect(1.0, 2.2, 1.2, 2.0);
  }

  ctx.restore();
}

export function drawWispGhost(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  timeSec: number
): void {
  const cx = e.x + e.w / 2;
  const bob = e.frozen ? 0 : Math.sin(e.phase * 2.0) * 2.5;
  const cy = WORLD_H - (e.y + e.h / 2 + bob);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(e.dir, 1);

  if (!e.frozen) {
    // Cool cyan spectral aura (cached sprite)
    ctx.drawImage(getGhostAura(), -24, -22, 48, 48);
  }

  const ripple = e.frozen ? 0 : Math.sin(e.phase * 2.6) * 2.2;
  const cloakMid = e.frozen ? '#5d6e85' : '#355c75';
  const hemGlow = e.frozen ? '#8394ad' : '#63ecff';

  // Tattered spectral shroud
  ctx.globalAlpha = e.frozen ? 0.92 : 0.88;
  ctx.fillStyle = cloakMid;
  ctx.beginPath();
  ctx.moveTo(-2, -16);
  ctx.quadraticCurveTo(7, -15, 9, -5);
  ctx.quadraticCurveTo(13, 2, 10, 12 + ripple * 0.4);
  ctx.lineTo(6, 8);
  ctx.lineTo(3, 16 - ripple * 0.5);
  ctx.lineTo(-1, 10);
  ctx.lineTo(-5, 16 + ripple * 0.6);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-13, 13 - ripple * 0.5);
  ctx.quadraticCurveTo(-11, 2, -9, -7);
  ctx.quadraticCurveTo(-8, -14, -2, -16);
  ctx.closePath();
  ctx.fill();

  // Luminous icy-cyan lower spectral hem
  ctx.fillStyle = hemGlow;
  ctx.globalAlpha = e.frozen ? 0.45 : 0.72;
  ctx.beginPath();
  ctx.moveTo(-11, 5);
  ctx.quadraticCurveTo(-1, 8, 10, 5);
  ctx.lineTo(10, 12 + ripple * 0.4);
  ctx.lineTo(6, 8);
  ctx.lineTo(3, 16 - ripple * 0.5);
  ctx.lineTo(-1, 10);
  ctx.lineTo(-5, 16 + ripple * 0.6);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-13, 13 - ripple * 0.5);
  ctx.closePath();
  ctx.fill();

  // Subtle spectral hood rim
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = e.frozen ? '#90a2bd' : '#7aeaff';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, -8, 8.2, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();

  // Deep shadowed hood interior
  ctx.globalAlpha = 1;
  ctx.fillStyle = e.frozen ? '#2f3848' : '#050912';
  ctx.beginPath();
  ctx.ellipse(1.5, -7.5, 4.6, 5.6, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Reaching shadowy claw hands
  ctx.strokeStyle = e.frozen ? '#525f73' : '#182430';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5, -1);
  ctx.lineTo(12, 2 + ripple * 0.3);
  ctx.moveTo(12, 2 + ripple * 0.3);
  ctx.lineTo(14.5, 0.5);
  ctx.moveTo(12, 2 + ripple * 0.3);
  ctx.lineTo(14.5, 3.5);
  ctx.stroke();

  // Subtle orbiting cyan wisp motes
  if (!e.frozen) {
    for (let i = 0; i < 3; i++) {
      const a = timeSec * 2.5 + i * 2.1;
      const mx = Math.cos(a) * 13;
      const my = Math.sin(a * 1.3) * 8 + 4;
      ctx.fillStyle = 'rgba(130, 245, 255, 0.72)';
      ctx.fillRect(mx, my, 2, 2);
    }
  }

  ctx.restore();
}

export function drawCaveSpider(
  ctx: CanvasRenderingContext2D,
  e: Enemy
): void {
  const cx = e.x + e.w / 2;
  const bottomY = WORLD_H - e.y;
  const gait = e.frozen ? 0 : e.phase * 1.9;

  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(e.dir, 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  const chitin = e.frozen ? '#5c6a82' : '#26202b';
  const chitinHi = e.frozen ? '#8fa1bd' : '#534559';
  const redMark = e.frozen ? '#7e8ba3' : '#cf2430';
  const legColor = e.frozen ? '#65738c' : '#3a3140';
  const rimColor = e.frozen ? '#9db0cc' : '#6c7c96';

  // 4 back legs + 4 front segmented legs
  const legAnchors = [-8, -3, 2, 7];
  for (let i = 0; i < 4; i++) {
    const step = e.frozen ? 0 : Math.sin(gait + i * 1.6) * 2.5;
    const ax = legAnchors[i] * 0.55;
    const ay = -9;
    const kneeX = legAnchors[i] * 1.55;
    const kneeY = -17 - (i % 2) * 2 + step * 0.5;
    const footX = legAnchors[i] * 1.85 + step * 0.6;
    const footY = -0.5;

    ctx.strokeStyle = legColor;
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Subtle moon rim on upper leg segment
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 0.8);
    ctx.lineTo(kneeX, kneeY - 0.8);
    ctx.stroke();
  }

  // Bulbous spider abdomen (rear)
  ctx.fillStyle = chitin;
  ctx.beginPath();
  ctx.ellipse(-5.5, -12, 8.5, 7.0, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.fillStyle = chitinHi;
  ctx.beginPath();
  ctx.ellipse(-6, -15, 5.0, 2.4, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Crimson dorsal hourglass/chevron markings
  ctx.fillStyle = redMark;
  ctx.beginPath();
  ctx.moveTo(-8.2, -16.2);
  ctx.lineTo(-3.2, -13);
  ctx.lineTo(-8.2, -9.8);
  ctx.lineTo(-5.8, -13);
  ctx.closePath();
  ctx.fill();

  // Tiny wet chitin highlights and mottled carapace specks.
  ctx.fillStyle = e.frozen ? 'rgba(218, 229, 245, 0.28)' : 'rgba(192, 151, 167, 0.30)';
  for (let i = 0; i < 5; i++) {
    const sx = -10 + i * 2.1;
    const sy = -16 + (i % 2) * 2.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 0.65, 0.45, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = e.frozen ? 'rgba(212, 228, 248, 0.34)' : 'rgba(161, 117, 139, 0.42)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.arc(-5.5, -12.2, 6.8, Math.PI * 1.12, Math.PI * 1.78);
  ctx.stroke();

  // Armored cephalothorax (front)
  ctx.fillStyle = chitin;
  ctx.beginPath();
  ctx.ellipse(5, -9.5, 6.4, 5.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Sharp mandibles / fangs
  ctx.fillStyle = e.frozen ? '#6d788f' : '#3d282c';
  ctx.beginPath();
  ctx.moveTo(9.5, -8);
  ctx.lineTo(13, -5);
  ctx.lineTo(10, -5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawAllEnemies(
  ctx: CanvasRenderingContext2D,
  enemies: readonly Enemy[],
  timeSec: number,
  showDissolveMeter: boolean
): void {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.type === 'crawler') {
      drawCaveSpider(ctx, e);
    } else if (e.type === 'ghost') {
      drawWispGhost(ctx, e, timeSec);
    } else {
      drawCaveBat(ctx, e, timeSec);
    }

    if (showDissolveMeter && e.frozenFrames > 6) {
      const frac = Math.min(1, e.frozenFrames / DISSOLVE_FRAMES);
      const barW = 26;
      const barX = e.x + e.w / 2 - barW / 2;
      const barY = WORLD_H - (e.y + e.h + 9);
      ctx.fillStyle = 'rgba(8, 10, 16, 0.78)';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
      ctx.fillStyle = 'rgba(255, 200, 90, 0.95)';
      ctx.fillRect(barX, barY, barW * frac, 3);
    }
  }
}

export function drawEnemyGlowingEyes(
  ctx: CanvasRenderingContext2D,
  enemies: readonly Enemy[]
): void {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.frozen) continue;

    if (e.type === 'ghost') {
      const bob = Math.sin(e.phase * 2.0) * 2.5;
      const cy = WORLD_H - (e.y + e.h / 2 + bob) - 7.5;
      const cx = e.x + e.w / 2 + e.dir * 1.5;
      drawGlowingEye(ctx, cx - 2.3, cy, 1.5, '#d6fbff', true);
      drawGlowingEye(ctx, cx + 2.3, cy, 1.5, '#d6fbff', true);
    } else if (e.type === 'crawler') {
      const cx = e.x + e.w / 2 + e.dir * 8.5;
      const cy = WORLD_H - e.y - 10;
      drawGlowingEye(ctx, cx - 1.5, cy, 1.5, '#ff4d4d', false);
      drawGlowingEye(ctx, cx + 2.0, cy - 0.8, 1.2, '#ff6666', false);
      drawGlowingEye(ctx, cx - 2.5, cy - 2.2, 0.9, '#ff4d4d', false);
    } else {
      const cx = e.x + e.w / 2;
      const cy = WORLD_H - (e.y + e.h / 2) - 1;
      drawGlowingEye(ctx, cx - 2.4, cy, 1.4, '#ff4040', false);
      drawGlowingEye(ctx, cx + 2.4, cy, 1.4, '#ff4040', false);
    }
  }
}
