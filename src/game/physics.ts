import {
  COYOTE_FRAMES,
  GRAVITY,
  JUMP_BUFFER_FRAMES,
  JUMP_SPEED,
  MAX_FALL,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  WORLD_H,
  WORLD_W,
} from './config';
import type { InputState, Platform, Player } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function createPlayer(x: number, y: number): Player {
  return {
    x,
    y,
    w: PLAYER_WIDTH,
    h: PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    knockVx: 0,
    knockFrames: 0,
    coyoteFrames: 0,
    jumpBufferFrames: 0,
    scaleX: 1,
    scaleY: 1,
    walkDist: 0,
    crouching: false,
    landFrames: 0,
  };
}

export interface MoveResult {
  jumped: boolean;
  landed: boolean;
}

export function movePlayer(
  p: Player,
  platforms: readonly Platform[],
  input: InputState
): MoveResult {
  let jumped = false;
  const wasOnGround = p.onGround;

  if (p.onGround) {
    p.coyoteFrames = COYOTE_FRAMES;
  } else if (p.coyoteFrames > 0) {
    p.coyoteFrames--;
  }

  if (input.jumpJustPressed) {
    p.jumpBufferFrames = JUMP_BUFFER_FRAMES;
  } else if (p.jumpBufferFrames > 0) {
    p.jumpBufferFrames--;
  }

  p.vx = 0;
  if (input.left) {
    p.vx = -MOVE_SPEED;
    p.facing = -1;
  }
  if (input.right) {
    p.vx = MOVE_SPEED;
    p.facing = 1;
  }

  const canJump = p.onGround || p.coyoteFrames > 0;
  if (p.jumpBufferFrames > 0 && canJump && p.knockFrames === 0) {
    p.vy = JUMP_SPEED;
    p.onGround = false;
    p.coyoteFrames = 0;
    p.jumpBufferFrames = 0;
    p.scaleX = 0.86;
    p.scaleY = 1.16;
    jumped = true;
  }

  if (p.knockFrames > 0) {
    p.vx = p.knockVx;
    p.knockFrames--;
  }

  // Move X & resolve horizontal collisions
  p.x += p.vx;
  for (let i = 0; i < platforms.length; i++) {
    const q = platforms[i];
    if (!rectsOverlap(p, q)) continue;
    if (p.vx > 0) p.x = q.x - p.w;
    else if (p.vx < 0) p.x = q.x + q.w;
  }
  if (p.x < 0) p.x = 0;
  if (p.x + p.w > WORLD_W) p.x = WORLD_W - p.w;

  // Move Y & resolve vertical collisions
  p.vy -= GRAVITY;
  if (p.vy < -MAX_FALL) p.vy = -MAX_FALL;
  p.y += p.vy;
  p.onGround = false;
  for (let i = 0; i < platforms.length; i++) {
    const q = platforms[i];
    if (!rectsOverlap(p, q)) continue;
    if (p.vy < 0) {
      p.y = q.y + q.h;
      p.vy = 0;
      p.onGround = true;
    } else if (p.vy > 0) {
      p.y = q.y - p.h;
      p.vy = 0;
    }
  }
  if (p.y + p.h > WORLD_H) {
    p.y = WORLD_H - p.h;
    p.vy = 0;
  }

  const landed = !wasOnGround && p.onGround;
  if (landed) {
    p.scaleX = 1.2;
    p.scaleY = 0.8;
    p.landFrames = 8;
  } else if (p.landFrames > 0) {
    p.landFrames--;
  }

  p.crouching = Boolean(input.down && p.onGround && p.vx === 0 && p.knockFrames === 0);

  // Smoothly damp squash-and-stretch back to 1.0
  p.scaleX += (1 - p.scaleX) * 0.25;
  p.scaleY += (1 - p.scaleY) * 0.25;
  if (p.onGround && p.vx !== 0) {
    p.walkDist += Math.abs(p.vx);
  }

  return { jumped, landed };
}
