// Exact constants ported from Kareem-Hany-77/lantern-keeper (src/core/config.h & level_tuning.cpp)

export const WORLD_W = 800;
export const WORLD_H = 600;
export const TILE_SIZE = 40;
export const LEVEL_ROWS = 15;
export const LEVEL_COLS = 20;
export const LEVEL_COUNT = 10;
export const FIXED_DT = 1 / 60; // 60 Hz deterministic simulation step

// Physics (units per 60Hz tick; world Y=0 is bottom, Y=600 is top)
export const GRAVITY = 0.6;
export const JUMP_SPEED = 12.0; // jump height = v^2 / (2g) = 120 px
export const MOVE_SPEED = 4.5;
export const MAX_FALL = 15.0;

// Feel helpers (subtle coyote & jump buffer without changing jump height)
export const COYOTE_FRAMES = 5;
export const JUMP_BUFFER_FRAMES = 6;

// Player hitbox (matches 28x40 sprite)
export const GAME_ART_SCALE = 0.8;
export const PLAYER_WIDTH = 22;
export const PLAYER_HEIGHT = 32;

// Oil + Light
export const OIL_MAX = 100.0;
export const OIL_DRAIN = 0.055; // per tick (~30.3 s from full to empty at 1.0x)
export const OIL_PICKUP = 20.0;
export const LIGHT_MIN_R = 36.0;
export const LIGHT_MAX_R = 164.0;

// Enemies
export const CRAWLER_SPEED = 1.8;
export const BAT_SPEED = 1.8;
export const GHOST_SPEED = 1.3;
export const BAT_RANGE = 380.0;
export const FREEZE_FACTOR = 0.6;
export const ENEMY_HIT_OIL = 20.0;
export const KNOCK_SPEED = 3.5;
export const KNOCK_HOP = 5.0;
export const KNOCK_FRAMES = 6;
export const HIT_INVULN = 90;
export const FALL_OIL = 25.0;
export const DISSOLVE_FRAMES = 240; // 4 seconds at 60 FPS
export const MAX_ENEMIES = 16;
export const MAX_OIL_DROPS = 32;
export const FLASH_FRAMES = 24;

// Level rating (oil left fraction when reaching the door)
export const STAR3_OIL = 0.60;
export const STAR2_OIL = 0.30;

// Per-level difficulty multipliers (levels 1..10)
export const LEVEL_DRAIN_MUL: readonly number[] = [
  1.00, 1.00, 1.05, 1.10, 1.15, 1.20, 1.25, 1.30, 1.40, 1.50,
];

export const LEVEL_SPEED_MUL: readonly number[] = [
  1.00, 1.00, 1.00, 1.05, 1.05, 1.10, 1.10, 1.10, 1.15, 1.15,
];
