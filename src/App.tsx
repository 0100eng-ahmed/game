/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { PauseModal } from './components/PauseModal';
import { ResultsModal } from './components/ResultsModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import { FIXED_DT, LEVEL_COUNT, WORLD_H, WORLD_W } from './game/config';
import {
  createGameWorld,
  getHudSnapshot,
  getLightCenter,
  stepGameWorld,
  type GameWorld,
} from './game/engine';
import { ParticlePool } from './game/particles';
import {
  completeLevelProgress,
  loadProgress,
  unlockAllProgress,
  updateBestSurvivalProgress,
} from './game/progress';
import { CANVAS_SCALE } from './game/art/environmentArt';
import {
  loadRendererAssets,
  renderGameWorld,
  renderTitleBackdrop,
  type RendererAssets,
} from './game/renderer';
import { loadSettings, saveSettings, type GameSettings } from './game/settings';
import type {
  BodyState,
  GameMode,
  HudSnapshot,
  InputState,
  ProgressData,
  ScreenState,
} from './game/types';

function readInitialAutostart(): {
  auto: boolean;
  mode: GameMode;
  level: number;
} {
  if (typeof window === 'undefined') {
    return { auto: false, mode: 'survival', level: 1 };
  }
  const params = new URLSearchParams(window.location.search);
  const auto = params.get('autostart') === '1';
  const levelParam = Number(params.get('level') ?? '0');
  const modeParam = params.get('mode');
  if (modeParam === 'levels' || (levelParam >= 1 && levelParam <= LEVEL_COUNT)) {
    return {
      auto,
      mode: 'levels',
      level: Math.max(1, Math.min(LEVEL_COUNT, levelParam || 1)),
    };
  }
  return { auto, mode: 'survival', level: 1 };
}

export default function App() {
  const initialConfig = useRef(readInitialAutostart());
  const [progress, setProgress] = useState<ProgressData>(() => loadProgress());
  const progressRef = useRef<ProgressData>(progress);

  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    sound.setMuted(loaded.muted);
    return loaded;
  });
  const settingsRef = useRef<GameSettings>(settings);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const settingsOpenRef = useRef<boolean>(false);

  const [screen, setScreen] = useState<ScreenState>(() =>
    initialConfig.current.auto ? 'playing' : 'title'
  );
  const screenRef = useRef<ScreenState>(screen);

  const worldRef = useRef<GameWorld>(
    initialConfig.current.auto
      ? createGameWorld(
          initialConfig.current.mode,
          initialConfig.current.level
        )
      : createGameWorld('levels', 2)
  );
  // Showcase Level 2 ("Stairway") on Title Screen backdrop
  const previewWorldRef = useRef<GameWorld>(createGameWorld('levels', 2));

  const [hud, setHud] = useState<HudSnapshot>(() =>
    getHudSnapshot(worldRef.current, progressRef.current)
  );
  const [trailOilPercent, setTrailOilPercent] = useState<number>(100);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<RendererAssets | null>(null);
  const particlesRef = useRef<ParticlePool>(new ParticlePool());

  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef<{ left: boolean; right: boolean; jump: boolean }>(
    { left: false, right: false, jump: false }
  );
  const jumpQueuedRef = useRef<boolean>(false);

  const syncHudFromWorld = useCallback(() => {
    const snap = getHudSnapshot(worldRef.current, progressRef.current);
    setHud((prev) => {
      if (
        prev.mode === snap.mode &&
        prev.level === snap.level &&
        prev.oilPercent === snap.oilPercent &&
        prev.seconds === snap.seconds &&
        prev.bestSurvival === snap.bestSurvival &&
        prev.danger === snap.danger &&
        prev.dropsGot === snap.dropsGot &&
        prev.dropsTotal === snap.dropsTotal &&
        prev.paused === snap.paused &&
        prev.result === snap.result
      ) {
        return prev;
      }
      return snap;
    });
  }, []);

  useEffect(() => {
    if (hud.oilPercent > trailOilPercent) {
      setTrailOilPercent(hud.oilPercent);
      return;
    }
    const timer = window.setTimeout(() => {
      setTrailOilPercent(hud.oilPercent);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [hud.oilPercent, trailOilPercent]);

  useEffect(() => {
    let state: BodyState = 'title';
    if (screen === 'playing') {
      if (hud.result) state = 'gameover';
      else if (hud.paused) state = 'paused';
      else state = 'playing';
    }
    document.body.dataset.state = state;
    screenRef.current = screen;
  }, [screen, hud.paused, hud.result]);

  useEffect(() => {
    settingsOpenRef.current = settingsOpen;
  }, [settingsOpen]);

  const clearInputs = useCallback(() => {
    heldKeysRef.current.clear();
    touchHeldRef.current = { left: false, right: false, jump: false };
    jumpQueuedRef.current = false;
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    settingsRef.current = next;
    sound.setMuted(next.muted);
    saveSettings(next);
    setSettings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next: GameSettings = {
      ...settingsRef.current,
      muted: !settingsRef.current.muted,
    };
    handleSettingsChange(next);
  }, [handleSettingsChange]);

  const startRun = useCallback(
    (mode: GameMode, level: number) => {
      clearInputs();
      particlesRef.current.clear();
      setSettingsOpen(false);
      const nextWorld = createGameWorld(mode, level);
      worldRef.current = nextWorld;
      setScreen('playing');
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setTrailOilPercent(100);
      setHud(getHudSnapshot(nextWorld, progressRef.current));
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      canvasRef.current?.focus();
    },
    [clearInputs]
  );

  const handleRestart = useCallback(() => {
    const w = worldRef.current;
    startRun(w.mode, w.level);
  }, [startRun]);

  const handlePauseToggle = useCallback(() => {
    const w = worldRef.current;
    if (screenRef.current !== 'playing' || w.won || w.lost) return;
    w.paused = !w.paused;
    clearInputs();
    syncHudFromWorld();
  }, [clearInputs, syncHudFromWorld]);

  const handleResume = useCallback(() => {
    const w = worldRef.current;
    w.paused = false;
    setSettingsOpen(false);
    clearInputs();
    syncHudFromWorld();
    canvasRef.current?.focus();
  }, [clearInputs, syncHudFromWorld]);

  const handleGoToMenu = useCallback(() => {
    clearInputs();
    setSettingsOpen(false);
    worldRef.current.paused = false;
    setScreen('title');
    screenRef.current = 'title';
    document.body.dataset.state = 'title';
  }, [clearInputs]);

  const handleUnlockAll = useCallback(() => {
    const updated = unlockAllProgress(progressRef.current);
    progressRef.current = updated;
    setProgress(updated);
  }, []);

  const handleTouchInput = useCallback(
    (action: 'left' | 'right' | 'jump', down: boolean) => {
      if (action === 'jump' && down && !touchHeldRef.current.jump) {
        jumpQueuedRef.current = true;
      }
      touchHeldRef.current[action] = down;
    },
    []
  );

  const handleOpenSettingsFromHud = useCallback(() => {
    if (screenRef.current === 'playing' && !worldRef.current.paused) {
      worldRef.current.paused = true;
      clearInputs();
      syncHudFromWorld();
    }
    setSettingsOpen(true);
  }, [clearInputs, syncHudFromWorld]);

  // Global gameplay keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpenRef.current) return;
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }
      if (screenRef.current !== 'playing') return;
      const w = worldRef.current;

      if (!w.paused && !w.won && !w.lost) {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handlePauseToggle();
          return;
        }
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRestart();
          return;
        }
      }

      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }

      const code = e.code;
      const wasDown = heldKeysRef.current.has(code);
      heldKeysRef.current.add(code);

      if (
        !wasDown &&
        (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')
      ) {
        jumpQueuedRef.current = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const onBlurOrHide = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, [clearInputs, handlePauseToggle, handleRestart, handleToggleMute]);

  // Main 60Hz fixed-timestep simulation + 2x HD Canvas2D render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const assets = assetsRef.current ?? (assetsRef.current = loadRendererAssets());

    let rafId = 0;
    let lastTime = performance.now();
    let lastIdleDraw = 0;
    let accumulator = 0;
    let elapsedSec = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      elapsedSec += dt;

      if (screenRef.current === 'playing') {
        const w = worldRef.current;
        const isFrozenState = w.paused || w.won || w.lost;

        if (!isFrozenState) {
          accumulator += dt;
          while (accumulator >= FIXED_DT) {
            accumulator -= FIXED_DT;
            const held = heldKeysRef.current;
            const touch = touchHeldRef.current;
            const input: InputState = {
              left: held.has('ArrowLeft') || held.has('KeyA') || touch.left,
              right: held.has('ArrowRight') || held.has('KeyD') || touch.right,
              jumpHeld:
                held.has('Space') ||
                held.has('ArrowUp') ||
                held.has('KeyW') ||
                touch.jump,
              jumpJustPressed: jumpQueuedRef.current,
              down: held.has('ArrowDown') || held.has('KeyS'),
            };
            jumpQueuedRef.current = false;

            const events = stepGameWorld(w, input, progressRef.current);

            if (events.jumped) {
              sound.playJump();
              particlesRef.current.emitDust(
                w.player.x + w.player.w / 2,
                w.player.y,
                4
              );
            }
            if (events.landed) {
              sound.playLand();
              particlesRef.current.emitDust(
                w.player.x + w.player.w / 2,
                w.player.y,
                5
              );
            }
            if (events.oilPickedUp > 0) {
              sound.playPickup();
              for (const pos of events.pickupPositions) {
                particlesRef.current.emitBurst(
                  pos.x,
                  pos.y,
                  12,
                  2.6,
                  255,
                  195,
                  70,
                  3
                );
              }
            }
            if (events.dissolvedCount > 0) {
              sound.playDissolve();
              for (const pos of events.dissolvedPositions) {
                particlesRef.current.emitBurst(
                  pos.x,
                  pos.y,
                  16,
                  3.0,
                  130,
                  235,
                  255,
                  3.5
                );
              }
            }
            if (events.hitEnemy || events.fellInPit) {
              sound.playHit();
              particlesRef.current.emitBurst(
                w.player.x + w.player.w / 2,
                w.player.y + w.player.h / 2,
                14,
                3.2,
                240,
                65,
                55,
                3
              );
            }

            // Ambient lantern embers + distant cyan cave wisps
            if (settingsRef.current.atmosphericFx) {
              if (Math.random() < 0.16) {
                const { lx, ly } = getLightCenter(w.player);
                particlesRef.current.emit(
                  lx + w.player.facing * 8 + (Math.random() - 0.5) * 8,
                  ly + (Math.random() - 0.5) * 8,
                  (Math.random() - 0.5) * 0.35,
                  0.35 + Math.random() * 0.5,
                  28,
                  2,
                  255,
                  185,
                  75
                );
              }
              if (Math.random() < 0.08) {
                particlesRef.current.emit(
                  Math.random() * WORLD_W,
                  20 + Math.random() * 140,
                  (Math.random() - 0.5) * 0.2,
                  0.25 + Math.random() * 0.35,
                  42,
                  1.8,
                  110,
                  220,
                  255
                );
              }
            }

            particlesRef.current.update();

            if (events.finished) {
              if (events.finished.kind === 'won') {
                sound.playWin();
                const updated = completeLevelProgress(
                  progressRef.current,
                  w.level,
                  events.finished.stars
                );
                progressRef.current = updated;
                setProgress(updated);
              } else if (events.finished.kind === 'survival') {
                sound.playLose();
                const { progress: updated } = updateBestSurvivalProgress(
                  progressRef.current,
                  events.finished.seconds
                );
                progressRef.current = updated;
                setProgress(updated);
              } else {
                sound.playLose();
              }
            }
          }

          syncHudFromWorld();
          renderGameWorld(
            ctx,
            worldRef.current,
            assets,
            particlesRef.current,
            elapsedSec,
            {
              screenShake: settingsRef.current.screenShake,
              atmosphericFx: settingsRef.current.atmosphericFx,
            }
          );
        } else if (now - lastIdleDraw >= 90) {
          lastIdleDraw = now;
          syncHudFromWorld();
          renderGameWorld(
            ctx,
            worldRef.current,
            assets,
            particlesRef.current,
            elapsedSec,
            {
              screenShake: settingsRef.current.screenShake,
              atmosphericFx: settingsRef.current.atmosphericFx,
            }
          );
        }
      } else if (now - lastIdleDraw >= 50) {
        lastIdleDraw = now;
        for (const d of previewWorldRef.current.drops) {
          d.phase += 0.08;
        }
        for (const e of previewWorldRef.current.enemies) {
          e.phase += 0.1;
        }
        renderTitleBackdrop(
          ctx,
          previewWorldRef.current,
          assets,
          elapsedSec,
          settingsRef.current.atmosphericFx
        );
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [syncHudFromWorld]);

  return (
    <main className="relative w-screen h-screen bg-[#05070c] flex items-center justify-center overflow-hidden">
      <div className="relative w-full h-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={WORLD_W * CANVAS_SCALE}
          height={WORLD_H * CANVAS_SCALE}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="Lantern Keeper Game Canvas"
          className="w-full h-full max-w-[133.333vh] max-h-[75vw] object-contain outline-none shadow-[0_0_70px_rgba(0,0,0,0.95)]"
        />
      </div>

      {screen === 'title' && !settingsOpen && (
        <TitleScreen
          bestSurvival={progress.bestSurvival}
          onStartSurvival={() => startRun('survival', 0)}
          onOpenLevels={() => setScreen('level_select')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'level_select' && (
        <LevelSelectScreen
          progress={progress}
          onSelectLevel={(lvl) => startRun('levels', lvl)}
          onUnlockAll={handleUnlockAll}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'playing' && (
        <>
          <GameHud
            hud={hud}
            trailOilPercent={trailOilPercent}
            muted={settings.muted}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettingsFromHud}
            onRestart={handleRestart}
            onPause={handlePauseToggle}
            onTouchInput={handleTouchInput}
          />
          {hud.paused && !hud.result && !settingsOpen && (
            <PauseModal
              onResume={handleResume}
              onRestart={handleRestart}
              onOpenSettings={() => setSettingsOpen(true)}
              onMenu={handleGoToMenu}
            />
          )}
          {hud.result && (
            <ResultsModal
              result={hud.result}
              onNextLevel={() => startRun('levels', hud.level + 1)}
              onRestart={handleRestart}
              onMenu={handleGoToMenu}
            />
          )}
        </>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
