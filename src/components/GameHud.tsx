import React from 'react';
import { LEVEL_COUNT } from '../game/config';
import type { HudSnapshot } from '../game/types';
import {
  OilDropIconSvg,
  PauseIconSvg,
  RestartIconSvg,
  SettingsIconSvg,
  SoundIconSvg,
} from './LanternIcons';

interface GameHudProps {
  hud: HudSnapshot;
  trailOilPercent: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onPause: () => void;
  onTouchInput: (action: 'left' | 'right' | 'jump', down: boolean) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function GameHud({
  hud,
  trailOilPercent,
  muted,
  onToggleMute,
  onOpenSettings,
  onRestart,
  onPause,
  onTouchInput,
}: GameHudProps) {
  const lowOil = hud.oilPercent < 25;
  const midOil = hud.oilPercent < 50 && !lowOil;

  const barColor = lowOil
    ? 'bg-[#dc3535] animate-pulse'
    : midOil
      ? 'bg-[#e8b431]'
      : 'bg-[#eb8b1c]';

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top perimeter HUD clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-left: Ornate Level / Survival Plaque */}
        <div className="gothic-hud-card px-3 sm:px-4 py-1.5 sm:py-2 min-w-0">
          <div className="font-display text-xs sm:text-base font-bold tracking-[0.12em] text-[#f2ba5a] leading-tight whitespace-nowrap">
            {hud.mode === 'survival'
              ? 'SURVIVAL'
              : `LEVEL ${hud.level} / ${LEVEL_COUNT}`}
          </div>
          {hud.mode === 'survival' ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs font-mono-num text-[#d6cfc2]">
              <span className="whitespace-nowrap">TIME {formatClock(hud.seconds)}</span>
              <span className="text-[#786f60] hidden sm:inline">·</span>
              <span className="whitespace-nowrap">BEST {formatClock(hud.bestSurvival)}</span>
              <span className="text-[#786f60] hidden sm:inline">·</span>
              <span className={`whitespace-nowrap ${hud.danger >= 5 ? 'text-[#ff7847]' : ''}`}>
                DANGER {hud.danger}
              </span>
            </div>
          ) : (
            <div className="mt-0.5 flex items-center gap-2 text-[11px] sm:text-xs text-[#cfc8ba] tracking-wide">
              <span className="truncate">{hud.levelName}</span>
              <span className="text-[#786f60]" aria-hidden="true">·</span>
              <span className="font-mono-num text-[#e3b968] whitespace-nowrap">
                {hud.dropsGot}/{hud.dropsTotal} OIL
              </span>
            </div>
          )}
        </div>

        {/* Top-right: Oil Meter + Utility Buttons */}
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="gothic-hud-card px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2.5">
            <OilDropIconSvg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-2 sm:gap-3 mb-1">
                <span className="text-[10px] font-bold tracking-[0.14em] text-[#c7beae] uppercase">
                  OIL
                </span>
                <span
                  data-testid="hud-oil-percent"
                  className={`font-mono-num text-[11px] sm:text-xs font-bold ${
                    lowOil ? 'text-[#ff5959]' : 'text-[#f2ece1]'
                  }`}
                >
                  {hud.oilPercent}%
                </span>
              </div>
              <div className="relative w-24 sm:w-44 h-2.5 sm:h-3 bg-[#171924] border border-[#594423] overflow-hidden">
                {/* Delayed trailing drain ghost bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#ffe4a0]/45 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, trailOilPercent))}%` }}
                />
                {/* Live oil bar */}
                <div
                  className={`relative h-full transition-colors ${barColor}`}
                  style={{ width: `${Math.max(0, Math.min(100, hud.oilPercent))}%` }}
                >
                  <div className="w-full h-1/2 bg-white/25" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              title={muted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#0f111a]/92 border border-[#6e5429] text-[#e0d8c8] hover:border-[#f2c46d] hover:text-white cursor-pointer"
            >
              <SoundIconSvg muted={muted} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open settings"
              title="Settings"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#0f111a]/92 border border-[#6e5429] text-[#e0d8c8] hover:border-[#f2c46d] hover:text-white cursor-pointer"
            >
              <SettingsIconSvg />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart level (R)"
              title="Restart (R)"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#0f111a]/92 border border-[#6e5429] text-[#e0d8c8] hover:border-[#f2c46d] hover:text-white cursor-pointer"
            >
              <RestartIconSvg />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game (P or Esc)"
              title="Pause (P / Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#0f111a]/92 border border-[#6e5429] text-[#e0d8c8] hover:border-[#f2c46d] hover:text-white cursor-pointer"
            >
              <PauseIconSvg />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile-only touch controls (hidden on desktop md+) */}
      <div className="flex md:hidden items-end justify-between pb-2 pointer-events-auto">
        <div className="flex gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move Left"
            onPointerDown={() => onTouchInput('left', true)}
            onPointerUp={() => onTouchInput('left', false)}
            onPointerCancel={() => onTouchInput('left', false)}
            onPointerLeave={() => onTouchInput('left', false)}
            className="w-14 h-14 bg-[#0f111a]/88 border border-[#6e5429] text-[#f2ece1] font-bold text-lg active:bg-[#c97416]"
          >
            ◀
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move Right"
            onPointerDown={() => onTouchInput('right', true)}
            onPointerUp={() => onTouchInput('right', false)}
            onPointerCancel={() => onTouchInput('right', false)}
            onPointerLeave={() => onTouchInput('right', false)}
            className="w-14 h-14 bg-[#0f111a]/88 border border-[#6e5429] text-[#f2ece1] font-bold text-lg active:bg-[#c97416]"
          >
            ▶
          </button>
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Jump"
          onPointerDown={() => onTouchInput('jump', true)}
          onPointerUp={() => onTouchInput('jump', false)}
          onPointerCancel={() => onTouchInput('jump', false)}
          onPointerLeave={() => onTouchInput('jump', false)}
          className="px-6 h-14 bg-[#c97416]/90 border border-[#f2c46d] text-[#fff9ed] font-bold tracking-wider uppercase active:bg-[#e89125]"
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
