export type ScreenState = 'title' | 'level_select' | 'playing';
export type BodyState = 'title' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'survival' | 'levels';
export type EnemyType = 'crawler' | 'bat' | 'ghost';

export interface Platform {
  x: number;
  y: number; // bottom-left corner in world coordinates (0 = bottom)
  w: number;
  h: number;
}

export interface OilDrop {
  x: number;
  y: number;
  phase: number;
  active: boolean;
}

export interface Door {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
  knockVx: number;
  knockFrames: number;
  coyoteFrames: number;
  jumpBufferFrames: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  crouching: boolean;
  landFrames: number;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  dir: 1 | -1;
  onGround: boolean;
  frozen: boolean;
  frozenFrames: number;
  phase: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  down?: boolean;
}

export type ResultKind = 'won' | 'lost' | 'survival';

export interface ResultInfo {
  kind: ResultKind;
  seconds: number;
  oilPercent: number;
  stars: number;
  dropsGot: number;
  dropsTotal: number;
  lastLevel: boolean;
  best: number;
  newBest: boolean;
  danger: number;
  level: number;
  levelName: string;
}

export interface ProgressData {
  unlocked: number;
  done: boolean[]; // 1..LEVEL_COUNT
  stars: number[]; // 1..LEVEL_COUNT
  bestSurvival: number;
}

export interface HudSnapshot {
  mode: GameMode;
  level: number;
  levelName: string;
  oilPercent: number;
  seconds: number;
  bestSurvival: number;
  danger: number;
  dropsGot: number;
  dropsTotal: number;
  paused: boolean;
  result: ResultInfo | null;
}
