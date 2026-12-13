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
  ctx.scale(p.facing * p.scaleX * 1.14, p.scaleY * 1.14);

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
  const scarfShade = ctx.createLinearGradient(-3, -30, scarfTrail, -18);
  scarfShade.addColorStop(0, options.whiteFlash ? '#fff3e0' : '#642033');
  scarfShade.addColorStop(0.55, options.whiteFlash ? '#fff3e0' : '#351522');
  scarfShade.addColorStop(1, options.whiteFlash ? '#fff3e0' : '#1b1725');
  ctx.fillStyle = scarfShade;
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
  ctx.fillStyle = options.whiteFlash ? '#fff8eb' : '#96364e';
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
  // A fine antique-gold edge catches the lantern light along the torn scarf.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.9)' : 'rgba(201, 151, 91, 0.72)';
  ctx.lineWidth = 0.48;
  ctx.beginPath();
  ctx.moveTo(-2.5, -28.4);
  ctx.quadraticCurveTo(scarfTrail * 0.52, -30 + scarfWave * 1.8, scarfTrail - 2.8, -25 + scarfWave * 2.5 + scarfDrop * 0.7);
  ctx.stroke();
  ctx.restore();

  // Weather-worn cloak tail, kept behind the legs and tunic so every movement stays layered.
  ctx.save();
  ctx.translate(0, bodyDropY);
  const cloakTail = ctx.createLinearGradient(-13, -28, -3, -2);
  cloakTail.addColorStop(0, options.whiteFlash ? '#fff7eb' : '#4a2435');
  cloakTail.addColorStop(0.58, options.whiteFlash ? '#fff0e0' : '#2a1d2b');
  cloakTail.addColorStop(1, options.whiteFlash ? '#f5e7d5' : '#111923');
  ctx.fillStyle = cloakTail;
  ctx.beginPath();
  ctx.moveTo(-3.5, -28);
  ctx.quadraticCurveTo(-9.5, -30, -11.2, -23);
  ctx.lineTo(-13.5, -13);
  ctx.quadraticCurveTo(-16.0, -6, -11.4, -1.8);
  ctx.lineTo(-9.1, -4.0);
  ctx.lineTo(-7.8, -1.2);
  ctx.lineTo(-5.8, -5.0);
  ctx.quadraticCurveTo(-8.4, -12.5, -5.2, -18.0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(153, 91, 91, 0.55)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  // Three broken embroidered marks make the cloth feel old rather than freshly made.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(190, 135, 87, 0.58)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(-8.8, -23.5);
  ctx.quadraticCurveTo(-10.5, -18.5, -9.2, -15.6);
  ctx.moveTo(-10.8, -12.7);
  ctx.lineTo(-12.1, -8.2);
  ctx.moveTo(-7.3, -10.2);
  ctx.lineTo(-8.4, -6.7);
  ctx.stroke();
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

  // Hooded travel mantle behind the armor: deep plum cloth with a worn bronze seam.
  const mantleGrad = ctx.createLinearGradient(-10, -16, 2, 3);
  mantleGrad.addColorStop(0, options.whiteFlash ? '#fff5e6' : '#563043');
  mantleGrad.addColorStop(0.55, options.whiteFlash ? '#fff0df' : '#302331');
  mantleGrad.addColorStop(1, options.whiteFlash ? '#f3e4d4' : '#171b27');
  ctx.fillStyle = mantleGrad;
  ctx.beginPath();
  ctx.moveTo(-4.7, -15.4);
  ctx.quadraticCurveTo(-9.0, -14.8, -9.1, -9.2);
  ctx.lineTo(-7.1, 1.8);
  ctx.lineTo(-4.4, 0.7);
  ctx.lineTo(-2.7, -5.8);
  ctx.lineTo(2.6, -3.7);
  ctx.lineTo(5.2, 1.0);
  ctx.lineTo(6.8, -8.2);
  ctx.quadraticCurveTo(5.6, -14.7, 2.8, -15.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.82)' : 'rgba(170, 123, 84, 0.62)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  // Small crescent-like stitched emblem at the mantle clasp.
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#c39a62';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.arc(0.2, -14.1, 1.65, -1.1, 1.65);
  ctx.stroke();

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

  // Layered oatmeal field tunic: warm woven fabric with a shaded lower edge.
  const tunicGrad = ctx.createLinearGradient(-6, -15, 6, 1);
  tunicGrad.addColorStop(0, options.whiteFlash ? '#fff8ed' : '#aaa4a0');
  tunicGrad.addColorStop(0.48, options.whiteFlash ? '#fff3e2' : '#747782');
  tunicGrad.addColorStop(1, options.whiteFlash ? '#f5e7d5' : '#343747');
  ctx.fillStyle = tunicGrad;
  ctx.beginPath();
  ctx.roundRect(-5.5, -15, 11.5, 16, 3);
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(61, 40, 29, 0.72)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Dark leather side panels give the coat a stronger, tailored adventurer silhouette.
  const leatherPanel = options.whiteFlash ? '#fff1df' : '#493024';
  ctx.fillStyle = leatherPanel;
  ctx.beginPath();
  ctx.moveTo(-5.2, -14.1);
  ctx.lineTo(-3.8, -14.8);
  ctx.lineTo(-2.4, -10.3);
  ctx.lineTo(-3.5, -3.2);
  ctx.lineTo(-5.4, -1.2);
  ctx.lineTo(-6.0, -5.0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4.9, -14.2);
  ctx.lineTo(5.8, -12.5);
  ctx.lineTo(5.8, -4.2);
  ctx.lineTo(4.5, -1.1);
  ctx.lineTo(3.4, -7.7);
  ctx.closePath();
  ctx.fill();

  // Folded lapels frame the chest without exposing the undershirt.
  ctx.fillStyle = options.whiteFlash ? '#fff7ec' : '#72503a';
  ctx.beginPath();
  ctx.moveTo(-5.0, -15.0);
  ctx.lineTo(-1.6, -13.2);
  ctx.lineTo(-2.7, -8.5);
  ctx.lineTo(-5.2, -11.0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4.8, -15.0);
  ctx.lineTo(1.5, -13.0);
  ctx.lineTo(2.4, -8.5);
  ctx.lineTo(5.1, -10.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.85)' : 'rgba(190, 139, 86, 0.78)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-4.2, -13.9);
  ctx.lineTo(-2.9, -9.1);
  ctx.moveTo(4.1, -13.9);
  ctx.lineTo(2.8, -9.1);
  ctx.stroke();

  // Cross-body leather harness with a bright brass clasp and a small blue-green stone.
  ctx.strokeStyle = options.whiteFlash ? '#fff6e9' : '#2c1b16';
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.7, -13.0);
  ctx.lineTo(3.7, -4.3);
  ctx.stroke();
  ctx.strokeStyle = options.whiteFlash ? '#fffaf1' : '#a87843';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-3.8, -13.4);
  ctx.lineTo(3.5, -4.6);
  ctx.stroke();
  ctx.fillStyle = options.whiteFlash ? '#fff3dc' : '#d9a84e';
  ctx.fillRect(-0.1, -9.0, 2.7, 2.7);
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#3bc1c6';
  ctx.beginPath();
  ctx.moveTo(1.25, -8.8);
  ctx.lineTo(2.15, -7.5);
  ctx.lineTo(1.25, -6.5);
  ctx.lineTo(0.35, -7.5);
  ctx.closePath();
  ctx.fill();

  // Warm lantern rim and structured cloth folds.
  ctx.fillStyle = 'rgba(255, 190, 94, 0.28)';
  ctx.fillRect(2.9, -13.2, 1.6, 7.5);
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(67, 43, 32, 0.62)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-1.4, -12.1);
  ctx.quadraticCurveTo(-0.4, -8.0, -1.8, -3.4);
  ctx.moveTo(2.2, -4.0);
  ctx.quadraticCurveTo(3.2, -7.0, 2.5, -10.8);
  ctx.stroke();

  // Tailored seams and visible hand stitching.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.9)' : 'rgba(65, 39, 27, 0.78)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-2.6, -13);
  ctx.lineTo(-2.6, -4.2);
  ctx.moveTo(5.1, -11.5);
  ctx.lineTo(5.1, -4.5);
  ctx.stroke();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#e3c69b';
  for (let stitch = 0; stitch < 5; stitch++) {
    ctx.fillRect(-1.8 + stitch * 1.0, -2.0, 0.45, 0.65);
  }

  // Small brass rivets and a stitched utility pocket.
  ctx.fillStyle = options.whiteFlash ? '#fff7e9' : '#d6a451';
  for (const rivet of [-4.2, 4.2]) {
    ctx.beginPath();
    ctx.arc(rivet, -5.0, 0.65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = options.whiteFlash ? '#fff3df' : '#67432b';
  ctx.beginPath();
  ctx.roundRect(-4.7, -1.0, 3.0, 2.3, 0.55);
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#b98a50';
  ctx.lineWidth = 0.55;
  ctx.strokeRect(-4.4, -0.7, 2.4, 1.6);

  // Dark bronze/leather shoulder pauldron
  const pauldronGrad = ctx.createLinearGradient(-5, -17, 5, -10);
  pauldronGrad.addColorStop(0, options.whiteFlash ? '#fff8eb' : '#9a7047');
  pauldronGrad.addColorStop(0.42, options.whiteFlash ? '#fff0dc' : '#51404a');
  pauldronGrad.addColorStop(1, options.whiteFlash ? '#fff9f0' : '#211f2b');
  ctx.fillStyle = pauldronGrad;
  ctx.beginPath();
  ctx.ellipse(0.5, -13.5, 5.8, 3.6, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Etched crescent and fine radial engraving on the antique pauldron.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(224, 184, 120, 0.68)';
  ctx.lineWidth = 0.48;
  ctx.beginPath();
  ctx.arc(0.5, -13.55, 2.05, -1.25, 1.15);
  ctx.moveTo(-2.2, -14.5);
  ctx.quadraticCurveTo(0.2, -12.6, 2.5, -14.7);
  ctx.moveTo(-1.8, -12.1);
  ctx.lineTo(-2.8, -11.6);
  ctx.moveTo(2.9, -12.1);
  ctx.lineTo(3.7, -11.7);
  ctx.stroke();
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#c18c4c';
  ctx.lineWidth = 0.95;
  ctx.stroke();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.8)' : 'rgba(226, 190, 126, 0.58)';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.arc(0.5, -13.7, 4.6, Math.PI * 1.1, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#d9b06a';
  ctx.beginPath();
  ctx.arc(4.5, -13.8, 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Leather utility belt + brass buckle + side pouch
  const beltGrad = ctx.createLinearGradient(0, -4, 0, 0);
  beltGrad.addColorStop(0, options.whiteFlash ? '#fff4e4' : '#765034');
  beltGrad.addColorStop(1, options.whiteFlash ? '#fffaf0' : '#271812');
  ctx.fillStyle = beltGrad;
  ctx.fillRect(-6, -3.5, 12.5, 3.2);
  ctx.fillStyle = options.whiteFlash ? '#fff9ee' : '#d9a64c';
  ctx.fillRect(1.0, -3.8, 3.5, 3.6);
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#f2d48d';
  ctx.lineWidth = 0.65;
  ctx.strokeRect(1.45, -3.25, 2.55, 2.55);
  ctx.fillStyle = options.whiteFlash ? '#fff3df' : '#523421';
  ctx.beginPath();
  ctx.roundRect(-5, -2.5, 4.2, 4.5, 1);
  ctx.fill();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#a97743';
  ctx.beginPath();
  ctx.moveTo(-5, -2.5);
  ctx.lineTo(-0.8, -2.5);
  ctx.lineTo(-1.3, -0.8);
  ctx.lineTo(-4.7, -0.8);
  ctx.closePath();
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
  ctx.scale(1.08, 1.08);

  // Deep hood framing the face; the face is still visible, but the brow falls into shadow.
  const hoodGrad = ctx.createLinearGradient(-8, -16, 8, 4);
  hoodGrad.addColorStop(0, options.whiteFlash ? '#fff8ed' : '#604052');
  hoodGrad.addColorStop(0.48, options.whiteFlash ? '#fff0df' : '#281d2d');
  hoodGrad.addColorStop(1, options.whiteFlash ? '#f5e7d5' : '#101723');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(-4.8, 3.0);
  ctx.quadraticCurveTo(-8.4, -1.8, -7.6, -8.6);
  ctx.quadraticCurveTo(-7.0, -15.4, -0.5, -16.5);
  ctx.quadraticCurveTo(6.8, -16.4, 8.4, -9.2);
  ctx.quadraticCurveTo(9.3, -3.7, 5.9, 3.2);
  ctx.lineTo(4.8, -2.6);
  ctx.quadraticCurveTo(7.1, -7.7, 4.7, -11.1);
  ctx.quadraticCurveTo(0.0, -14.6, -3.8, -10.7);
  ctx.quadraticCurveTo(-5.8, -7.3, -3.4, -2.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.85)' : 'rgba(183, 137, 99, 0.72)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-6.4, -6.1);
  ctx.quadraticCurveTo(-7.0, -13.2, -0.6, -15.4);
  ctx.quadraticCurveTo(6.0, -15.8, 7.2, -7.2);
  ctx.stroke();
  // Tiny thread glints, not a bright outline, keep the hood mysterious in the cave.
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : 'rgba(206, 157, 103, 0.72)';
  ctx.fillRect(-5.9, -8.6, 0.55, 0.55);
  ctx.fillRect(-5.1, -11.4, 0.45, 0.45);
  ctx.fillRect(6.2, -9.2, 0.5, 0.5);

  // Warm auburn ponytail, layered so it reads clearly against the cave.
  const hairBounce = Math.sin(timeSec * 4.5 + p.walkDist * 0.2) * 1.4;
  const ponyGrad = ctx.createLinearGradient(-13, -2, -4, 7);
  ponyGrad.addColorStop(0, options.whiteFlash ? '#fff8ed' : '#2a1715');
  ponyGrad.addColorStop(0.55, options.whiteFlash ? '#fff1dc' : '#6c351f');
  ponyGrad.addColorStop(1, options.whiteFlash ? '#ffffff' : '#ad6539');
  ctx.fillStyle = ponyGrad;
  ctx.beginPath();
  ctx.moveTo(-4.0, -1.5);
  ctx.quadraticCurveTo(-11.5, -2.5 + hairBounce * 0.5, -13.0, 4.5 + hairBounce);
  ctx.quadraticCurveTo(-10.3, 8.0 + hairBounce, -6.1, 6.2 + hairBounce);
  ctx.quadraticCurveTo(-4.7, 4.6, -4.5, 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : 'rgba(28, 14, 12, 0.9)';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // A few curved copper strands give the tied hair volume and texture.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.75)' : 'rgba(205, 132, 75, 0.72)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-6.0, 0.4);
  ctx.quadraticCurveTo(-10.4, 2.2 + hairBounce, -10.8, 5.8 + hairBounce);
  ctx.moveTo(-5.4, 1.0);
  ctx.quadraticCurveTo(-8.6, 4.2 + hairBounce, -8.5, 6.5 + hairBounce);
  ctx.stroke();

  // Neck and mature adventurer face with a crisp warm contour.
  const skinGrad = ctx.createLinearGradient(-3.5, -4.5, 5.8, 5.5);
  skinGrad.addColorStop(0, options.whiteFlash ? '#ffffff' : '#f6d3b4');
  skinGrad.addColorStop(0.58, options.whiteFlash ? '#fff7ed' : '#e5ad89');
  skinGrad.addColorStop(1, options.whiteFlash ? '#fff0e0' : '#a9664d');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(0.9, 0.25, 5.1, 5.8, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.85)' : 'rgba(96, 48, 38, 0.86)';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Light catches the forehead, cheekbone and nose; the shadow keeps the profile defined.
  ctx.fillStyle = 'rgba(255, 229, 196, 0.55)';
  ctx.beginPath();
  ctx.ellipse(2.3, -1.4, 2.0, 2.5, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(171, 83, 69, 0.22)';
  ctx.beginPath();
  ctx.ellipse(3.1, 2.0, 1.7, 1.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Clearly visible eye: ivory sclera, chestnut iris, dark pupil and catchlight.
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#fff1dc';
  ctx.beginPath();
  ctx.ellipse(3.0, -1.05, 1.65, 0.95, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#b9823d';
  ctx.beginPath();
  ctx.arc(3.45, -1.05, 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#1b1416';
  ctx.beginPath();
  ctx.arc(3.63, -1.08, 0.43, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3.25, -1.48, 0.52, 0.42);
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#3a2119';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1.45, -2.25);
  ctx.quadraticCurveTo(3.0, -3.0, 4.7, -2.0);
  ctx.stroke();

  // Nose bridge and a restrained, determined mouth line.
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : 'rgba(125, 67, 53, 0.82)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(4.9, -0.25);
  ctx.lineTo(5.45, 0.75);
  ctx.lineTo(4.8, 1.1);
  ctx.moveTo(2.9, 3.25);
  ctx.quadraticCurveTo(4.0, 3.55, 4.9, 3.05);
  ctx.stroke();

  // Chestnut/auburn crown with dark silhouette and dimensional copper facets.
  const crownGrad = ctx.createLinearGradient(-4, -6, 4, 1);
  crownGrad.addColorStop(0, options.whiteFlash ? '#fff9ef' : '#1b1319');
  crownGrad.addColorStop(0.48, options.whiteFlash ? '#fff0dc' : '#4d2730');
  crownGrad.addColorStop(1, options.whiteFlash ? '#ffffff' : '#a15e42');
  ctx.fillStyle = crownGrad;
  ctx.beginPath();
  ctx.moveTo(-4.5, 0.5);
  ctx.quadraticCurveTo(-7.2, -3.8, -2.6, -6.1);
  ctx.quadraticCurveTo(2.2, -8.2, 5.1, -4.0);
  // Keep the lower hairline above the eye so the face remains readable in motion.
  ctx.quadraticCurveTo(3.8, -3.0, 1.7, -3.2);
  ctx.quadraticCurveTo(-0.2, -4.2, -1.8, -1.9);
  ctx.lineTo(-3.0, 1.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#21110e';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Side-swept fringe frames the brow but leaves the eye and cheek open.
  ctx.fillStyle = options.whiteFlash ? '#fff6e8' : '#482419';
  ctx.beginPath();
  ctx.moveTo(-3.9, -4.0);
  ctx.quadraticCurveTo(-1.3, -6.5, 1.2, -5.1);
  ctx.quadraticCurveTo(2.4, -4.6, 2.2, -3.0);
  ctx.quadraticCurveTo(0.1, -3.6, -1.0, -1.1);
  ctx.lineTo(-2.2, 0.1);
  ctx.quadraticCurveTo(-3.0, -2.0, -3.9, -4.0);
  ctx.closePath();
  ctx.fill();

  // Distinct copper edge highlights make the hairstyle readable at actual game scale.
  ctx.strokeStyle = options.whiteFlash ? 'rgba(255,255,255,0.85)' : 'rgba(221, 151, 91, 0.88)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-2.8, -5.3);
  ctx.quadraticCurveTo(-0.4, -7.2, 2.5, -5.6);
  ctx.moveTo(-2.4, -3.8);
  ctx.quadraticCurveTo(-0.8, -5.0, 0.8, -4.3);
  ctx.moveTo(4.0, -4.5);
  ctx.quadraticCurveTo(5.0, -2.8, 4.8, -1.4);
  ctx.stroke();

  // Fine freckles and a small ear detail add character without clutter.
  // A restrained diagonal scar and weathered freckles give the heroine a lived-in face.
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : 'rgba(111, 54, 47, 0.76)';
  ctx.lineWidth = 0.48;
  ctx.beginPath();
  ctx.moveTo(4.7, 1.7);
  ctx.lineTo(3.6, 3.5);
  ctx.stroke();
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : 'rgba(120, 65, 48, 0.62)';
  ctx.fillRect(2.2, 1.2, 0.42, 0.42);
  ctx.fillRect(2.9, 1.55, 0.38, 0.38);
  ctx.fillStyle = options.whiteFlash ? '#ffffff' : '#c98d68';
  ctx.beginPath();
  ctx.arc(-3.1, 0.4, 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end head

  // --- Front Arm & Ornate Brass Lantern ---
  const handX = 8.5;
  const handY = -5 + lanternLift;
  drawLimb(ctx, 2, -12, 6, -8.5 + lanternLift * 0.5, 3.5, options.whiteFlash ? '#fff8ec' : '#987457');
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
  const glassGrad = ctx.createLinearGradient(-2.6, 3.2, 2.6, 9.6);
  glassGrad.addColorStop(0, anim === 'death' ? '#3d2817' : '#ff8b1f');
  glassGrad.addColorStop(0.5, anim === 'death' ? '#2b1d16' : '#ffd36c');
  glassGrad.addColorStop(1, anim === 'death' ? '#17131a' : '#d96a17');
  ctx.fillStyle = glassGrad;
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
  ctx.strokeStyle = options.whiteFlash ? '#fff9ee' : '#33251f';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(-2.7, 3.2, 5.4, 6.4);
  ctx.beginPath();
  ctx.moveTo(-0.8, 3.2);
  ctx.lineTo(-0.8, 9.6);
  ctx.moveTo(0.8, 3.2);
  ctx.lineTo(0.8, 9.6);
  ctx.stroke();
  // Fine engraved crescent on the lantern's front plate and a second warm metal rim.
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : 'rgba(239, 192, 111, 0.9)';
  ctx.lineWidth = 0.48;
  ctx.beginPath();
  ctx.arc(0, 7.2, 1.1, -1.3, 1.3);
  ctx.stroke();
  ctx.fillStyle = options.whiteFlash ? '#fff8e9' : '#5b4431';
  ctx.fillRect(-3.2, 9.6, 6.4, 1.8);
  ctx.strokeStyle = options.whiteFlash ? '#ffffff' : '#d5a65a';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(-2.8, 10.0);
  ctx.lineTo(2.8, 10.0);
  ctx.stroke();

  ctx.restore(); // end lantern
  ctx.restore(); // end torso
  ctx.restore(); // end protagonist
}
