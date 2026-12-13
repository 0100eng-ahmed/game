import { WORLD_H } from '../config';
import type { Player } from '../types';

let cachedLanternHalo: HTMLCanvasElement | null = null;
function getLanternHalo(): HTMLCanvasElement {
  if (!cachedLanternHalo) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(24, 24, 1, 24, 24, 24);
    grad.addColorStop(0, 'rgba(255, 210, 105, 1)');
    grad.addColorStop(1, 'rgba(255, 140, 30, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 48, 48);
    cachedLanternHalo = c;
  }
  return cachedLanternHalo;
}

export type ProtagonistAnim =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'crouch'
  | 'climb'
  | 'hurt'
  | 'death';

export function resolveProtagonistAnim(
  p: Player,
  isHurt: boolean,
  isDead: boolean
): ProtagonistAnim {
  if (isDead) return 'death';
  if (isHurt && p.knockFrames > 0) return 'hurt';
  if (!p.onGround) return p.vy >= 0 ? 'jump' : 'fall';
  if (p.crouching) return 'crouch';
  if (p.landFrames > 0 && Math.abs(p.vx) < 0.5) return 'land';
  if (Math.abs(p.vx) >= 3.8) return 'run';
  if (Math.abs(p.vx) > 0.1) return 'walk';
  return 'idle';
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w: number,
  color: string
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawProtagonist(
  ctx: CanvasRenderingContext2D,
  p: Player,
  timeSec: number,
  options: {
    isHurt: boolean;
    isDead: boolean;
    whiteFlash: boolean;
    lanternLevel: number;
    overrideAnim?: ProtagonistAnim;
  }
): void {
  const anim =
    options.overrideAnim ??
    resolveProtagonistAnim(p, options.isHurt, options.isDead);

  // World bottom-left -> Canvas anchor at boot soles center
  const anchorX = p.x + p.w / 2;
  const anchorY = WORLD_H - p.y;

  // Pose angles and offsets driven deterministically by animation state
  let bodyDropY = 0;
  let torsoLean = 0;
  let legPhase = 0;
  let stride = 0;
  let lanternLift = 0;
  let lanternSwing = -p.vx * 0.08 + Math.sin(timeSec * 3.1) * 0.05;
  let scarfWave = Math.sin(timeSec * 5.2);

  switch (anim) {
    case 'idle':
      bodyDropY = Math.sin(timeSec * 2.4) * 0.7;
      torsoLean = 0.03;
      break;
    case 'walk':
    case 'run': {
      const cycle = p.walkDist * 0.22;
      legPhase = cycle;
      stride = anim === 'run' ? 6.5 : 4.8;
      bodyDropY = Math.abs(Math.sin(cycle)) * -1.8;
      torsoLean = anim === 'run' ? 0.16 : 0.09;
      scarfWave = Math.sin(timeSec * 10 + p.walkDist * 0.15);
      break;
    }
    case 'jump':
      bodyDropY = -1.5;
      torsoLean = 0.08;
      lanternLift = -3.5;
      lanternSwing = -0.22;
      break;
    case 'fall':
      bodyDropY = 0;
      torsoLean = -0.05;
      lanternLift = -2;
      lanternSwing = 0.2;
      break;
    case 'land':
      bodyDropY = 4.5;
      torsoLean = 0.18;
      lanternLift = 1.5;
      break;
    case 'crouch':
      bodyDropY = 8.5;
      torsoLean = 0.24;
      lanternLift = 2.0;
      break;
    case 'climb':
      legPhase = timeSec * 7;
      stride = 3.5;
      bodyDropY = Math.sin(timeSec * 7) * 1.2;
      torsoLean = 0.06;
      break;
    case 'hurt':
      bodyDropY = 1.5;
      torsoLean = -0.24;
      lanternSwing = 0.45;
      break;
    case 'death':
      bodyDropY = 15;
      torsoLean = 0.38;
      lanternLift = 6;
      break;
  }

  ctx.save();
  ctx.translate(anchorX, anchorY);
  // Slightly larger on-screen silhouette; gameplay body and collision bounds are untouched.
  ctx.scale(p.facing * p.scaleX * 1.08, p.scaleY * 1.08);

  // Soft ground shadow when grounded
  if (p.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Back Leg & Boot ---
  const backFootX =
    anim === 'jump'
      ? -5
      : anim === 'fall'
        ? -4
        : anim === 'crouch' || anim === 'death'
          ? -6
          : Math.sin(legPhase + Math.PI) * stride - 2;
  const backFootY =
    anim === 'jump'
      ? -6
      : anim === 'fall'
        ? -3
        : anim === 'crouch' || anim === 'death'
          ? -1
          : Math.max(0, Math.cos(legPhase + Math.PI) * 2.5) * -1;
  const backHipX = -2;
  const backHipY = -15 + bodyDropY;
  const backKneeX = (backHipX + backFootX) / 2 + 2.5;
  const backKneeY = (backHipY + backFootY) / 2 - 1;

  drawLimb(ctx, backHipX, backHipY, backKneeX, backKneeY, 4.4, '#1b202e');
  drawLimb(ctx, backKneeX, backKneeY, backFootX, backFootY - 2, 4.0, '#4f3220');
  // Boot cuff + sole
  ctx.fillStyle = '#3b2416';
  ctx.beginPath();
  ctx.roundRect(backFootX - 3, backFootY - 4, 7.5, 4.2, 1.5);
  ctx.fill();

  // --- Trailing Tattered Crimson Scarf (behind torso) ---
  const scarfTrail =
    anim === 'run' || anim === 'walk'
      ? -15 - Math.abs(p.vx) * 1.4
      : anim === 'jump'
        ? -13
        : anim === 'fall'
          ? -11
          : -11;
  const scarfDrop = anim === 'jump' ? 5 : anim === 'fall' ? -7 : 2;
  ctx.save();
  ctx.translate(0, bodyDropY);
  ctx.fillStyle = options.whiteFlash ? '#fff3e0' : '#781920';
  ctx.beginPath();
  ctx.moveTo(-3, -29);
  ctx.quadraticCurveTo(
    scarfTrail * 0.55,
    -30 + scarfWave * 2.4 + scarfDrop * 0.4,
    scarfTrail - 4,
    -25 + scarfWave * 3.2 + scarfDrop
  );
  ctx.lineTo(scarfTrail - 1, -21 + scarfWave * 2.6 + scarfDrop);
  ctx.lineTo(scarfTrail - 6, -19 + scarfWave * 2.2 + scarfDrop);
  ctx.quadraticCurveTo(scarfTrail * 0.45, -24 + scarfWave * 1.4, -2, -24);
  ctx.closePath();
  ctx.fill();

  // Lighter crimson scarf highlight ribbon
  ctx.fillStyle = options.whiteFlash ? '#fff8eb' : '#ba2f37';
  ctx.beginPath();
  ctx.moveTo(-2, -29);
  ctx.quadraticCurveTo(
    scarfTrail * 0.5,
    -31 + scarfWave * 2,
    scarfTrail - 2,
    -26 + scarfWave * 2.8 + scarfDrop * 0.8
  );
  ctx.lineTo(scarfTrail - 1, -24 + scarfWave * 2.5 + scarfDrop * 0.8);
  ctx.quadraticCurveTo(scarfTrail * 0.45, -27 + scarfWave * 1.2, -2, -26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- Front Leg & Boot ---
  const frontFootX =
    anim === 'jump'
      ? 4.5
      : anim === 'fall'
        ? 3.5
        : anim === 'crouch' || anim === 'death'
          ? 4
          : Math.sin(legPhase) * stride + 1.5;
  const frontFootY =
    anim === 'jump'
      ? -8
      : anim === 'fall'
        ? -2
        : anim === 'crouch' || anim === 'death'
          ? -1
          : Math.max(0, Math.cos(legPhase) * 2.5) * -1;
  const frontHipX = 1.5;
  const frontHipY = -15 + bodyDropY;
  const frontKneeX = (frontHipX + frontFootX) / 2 + 3.2;
  const frontKneeY = (frontHipY + frontFootY) / 2 - 1;

  drawLimb(ctx, frontHipX, frontHipY, frontKneeX, frontKneeY, 4.8, '#252c3f');
  drawLimb(ctx, frontKneeX, frontKneeY, frontFootX, frontFootY - 2, 4.3, '#6e472d');
  // Boot highlight & cuff
  ctx.fillStyle = '#855839';
  ctx.fillRect(frontKneeX - 1.5, frontKneeY - 1, 3.8, 2.5);
  ctx.fillStyle = '#4e301d';
  ctx.beginPath();
  ctx.roundRect(frontFootX - 3, frontFootY - 4.2, 8, 4.4, 1.5);
  ctx.fill();

  // --- Torso, Backpack, Tunic, Pauldron & Belt ---
  ctx.save();
  ctx.translate(0, -15 + bodyDropY);
  ctx.rotate(torsoLean);

  // Adventurer leather backpack
  ctx.fillStyle = options.whiteFlash ? '#fff2de' : '#4a3222';
  ctx.beginPath();
  ctx.roundRect(-10.5, -15, 7, 13, 2.5);
  ctx.fill();
  ctx.fillStyle = '#2d1e15';
  ctx.fillRect(-10, -10, 6.5, 2);
  // Bedroll / dagger hilt silhouette
  ctx.strokeStyle = '#6b4d35';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.lineTo(-12, 4);
  ctx.stroke();

  // Back arm (reaching/balancing)
  const backArmAngle =
    anim === 'run' || anim === 'walk' ? -Math.sin(legPhase) * 4 : -2;
  drawLimb(ctx, -3, -12, -7 + backArmAngle * 0.4, -3, 3.4, '#8d8578');
  // Fingerless glove
  ctx.fillStyle = '#3d281b';
  ctx.beginPath();
  ctx.arc(-7 + backArmAngle * 0.4, -2.5, 2.0, 0, Math.PI * 2);
  ctx.fill();

  // Cream/stone adventurer tunic
  ctx.fillStyle = options.whiteFlash ? '#fff7eb' : '#cfc5b4';
  ctx.beginPath();
  ctx.roundRect(-5.5, -15, 11.5, 16, 3);
  ctx.fill();
  // Warm lantern rim on front chest
  ctx.fillStyle = 'rgba(255, 198, 108, 0.32)';
  ctx.fillRect(2.5, -14, 3, 13);
  // Tunic shadow fold
  ctx.fillStyle = 'rgba(40, 35, 45, 0.28)';
  ctx.fillRect(-5, -14, 3.5, 14);

  // Tailored seams and tiny stitch marks add readable handcrafted detail at sprite scale.
  ctx.strokeStyle = 'rgba(91, 70, 54, 0.62)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-2.6, -13);
  ctx.lineTo(-2.6, -4.2);
  ctx.moveTo(5.1, -11.5);
  ctx.lineTo(5.1, -4.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(236, 214, 181, 0.82)';
  for (let stitch = 0; stitch < 4; stitch++) {
    ctx.fillRect(-1.6 + stitch * 1.1, -2.1, 0.45, 0.55);
  }

  // Dark bronze/leather shoulder pauldron
  ctx.fillStyle = options.whiteFlash ? '#fff4e4' : '#3a343b';
  ctx.beginPath();
  ctx.ellipse(0.5, -13.5, 5.8, 3.6, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#756658';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Leather utility belt + brass buckle + side pouch
  ctx.fillStyle = '#382216';
  ctx.fillRect(-6, -3.5, 12.5, 3.2);
  ctx.fillStyle = '#d49a3a';
  ctx.fillRect(1.2, -3.5, 3.2, 3.2);
  ctx.fillStyle = '#523421';
  ctx.beginPath();
  ctx.roundRect(-5, -2.5, 4.2, 4.5, 1);
  ctx.fill();

  // Crimson collar scarf wrap
  ctx.fillStyle = options.whiteFlash ? '#fff2de' : '#a8252d';
  ctx.beginPath();
  ctx.roundRect(-5.5, -17.5, 11.5, 4.8, 2.2);
  ctx.fill();
  ctx.fillStyle = '#d43c44';
  ctx.fillRect(-3.5, -17, 8, 1.8);

  // --- Head, Hair, Face & Ponytail ---
  ctx.save();
  ctx.translate(0.9, -21.8);

  // Messy flowing ponytail
  const hairBounce = Math.sin(timeSec * 4.5 + p.walkDist * 0.2) * 1.4;
  ctx.fillStyle = options.whiteFlash ? '#fff4e6' : '#4a2a18';
  ctx.beginPath();
  ctx.moveTo(-4.0, -1.5);
  ctx.quadraticCurveTo(-11.5, -2.5 + hairBounce * 0.5, -13.0, 4.5 + hairBounce);
  ctx.quadraticCurveTo(-8.5, 5.8 + hairBounce, -4.5, 2.2);
  ctx.closePath();
  ctx.fill();

  // Mature adventurer face profile
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#ebbca0';
  ctx.beginPath();
  ctx.ellipse(0.7, 0, 4.5, 5.0, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle warm lantern highlight on cheek & chin
  ctx.fillStyle = 'rgba(255, 210, 150, 0.42)';
  ctx.beginPath();
  ctx.ellipse(3.0, 0.8, 1.9, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive determined eye + brow
  ctx.fillStyle = '#1b1318';
  ctx.fillRect(2.2, -1.1, 1.9, 2.0);
  ctx.fillStyle = '#ffe5b4';
  ctx.fillRect(3.1, -0.9, 0.8, 0.8);
  ctx.strokeStyle = '#3d2214';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(1.5, -2.2);
  ctx.lineTo(4.4, -1.7);
  ctx.stroke();

  // Chestnut hair crown & parted bangs
  ctx.fillStyle = options.whiteFlash ? '#fff4e6' : '#3d2112';
  ctx.beginPath();
  ctx.arc(0, -1.6, 5.2, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(4.8, -2.0);
  ctx.quadraticCurveTo(1.8, -3.2, -0.8, -1.4);
  ctx.lineTo(-4.2, 2.2);
  ctx.closePath();
  ctx.fill();
  // Warm rim highlight along hair crown
  ctx.strokeStyle = '#8c5636';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0.2, -1.8, 4.6, Math.PI * 1.1, Math.PI * 1.85);
  ctx.stroke();

  // Fine chestnut hair strands catch the lantern rim light.
  ctx.strokeStyle = 'rgba(205, 139, 82, 0.58)';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(-3.4, -4.0);
  ctx.quadraticCurveTo(-1.2, -6.2, 1.5, -5.0);
  ctx.moveTo(-2.8, -2.4);
  ctx.quadraticCurveTo(-0.4, -4.5, 2.8, -3.8);
  ctx.stroke();

  ctx.restore(); // end head

  // --- Front Arm & Ornate Brass Lantern ---
  const handX = 8.5;
  const handY = -5 + lanternLift;
  drawLimb(ctx, 2, -12, 6, -8.5 + lanternLift * 0.5, 3.5, '#b8ae9e');
  drawLimb(ctx, 6, -8.5 + lanternLift * 0.5, handX, handY, 3.1, '#4f3524');
  // Glove
  ctx.fillStyle = '#301f15';
  ctx.beginPath();
  ctx.arc(handX, handY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Lantern hanging from hand
  ctx.save();
  ctx.translate(handX + 0.5, handY + 1);
  ctx.rotate(lanternSwing);

  const glowAlpha =
    anim === 'death' ? 0.15 : Math.max(0.2, 0.35 + options.lanternLevel * 0.55);

  // Lantern soft halo (cached sprite)
  const halo = getLanternHalo();
  ctx.save();
  ctx.globalAlpha = glowAlpha;
  ctx.drawImage(halo, -15, -8.5, 30, 30);
  ctx.restore();

  // Brass handle ring
  ctx.strokeStyle = '#a88446';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0.8, 1.7, 0, Math.PI * 2);
  ctx.stroke();

  // Lantern cap
  ctx.fillStyle = '#383033';
  ctx.beginPath();
  ctx.moveTo(-3.2, 3.2);
  ctx.lineTo(0, 1.6);
  ctx.lineTo(3.2, 3.2);
  ctx.closePath();
  ctx.fill();

  // Glass lantern chamber
  ctx.fillStyle = anim === 'death' ? '#3d2817' : '#ff991f';
  ctx.fillRect(-2.6, 3.2, 5.2, 6.4);
  if (anim !== 'death') {
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(-1.7, 4.2, 3.4, 4.4);
    ctx.fillStyle = '#fffce0';
    ctx.fillRect(-0.8, 5.2, 1.6, 2.5);
    // Glass reflection on the lantern's front pane.
    ctx.strokeStyle = 'rgba(255, 250, 216, 0.9)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-2.0, 4.0);
    ctx.lineTo(-2.0, 6.7);
    ctx.stroke();
  }

  // Iron cage ribs & base
  ctx.strokeStyle = '#2c2529';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-2.7, 3.2, 5.4, 6.4);
  ctx.beginPath();
  ctx.moveTo(-0.8, 3.2);
  ctx.lineTo(-0.8, 9.6);
  ctx.moveTo(0.8, 3.2);
  ctx.lineTo(0.8, 9.6);
  ctx.stroke();
  ctx.fillStyle = '#473c3b';
  ctx.fillRect(-3.2, 9.6, 6.4, 1.8);

  ctx.restore(); // end lantern
  ctx.restore(); // end torso
  ctx.restore(); // end protagonist
}
