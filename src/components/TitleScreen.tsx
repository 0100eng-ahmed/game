import React, { useEffect, useState } from 'react';
import { LanternEmblemSvg } from './LanternIcons';

interface TitleScreenProps {
  bestSurvival: number;
  onStartSurvival: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function TitleScreen({
  bestSurvival,
  onStartSurvival,
  onOpenLevels,
  onOpenSettings,
}: TitleScreenProps) {
  const [selected, setSelected] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setSelected((prev) => ((prev + 2) % 3) as 0 | 1 | 2);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSelected((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (selected === 0) onStartSurvival();
        else if (selected === 1) onOpenLevels();
        else onOpenSettings();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, onStartSurvival, onOpenLevels, onOpenSettings]);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-between py-7 px-4 pointer-events-none">
      {/* Ornate gothic negative-space lockup */}
      <div className="flex flex-col items-center mt-2 sm:mt-6 pointer-events-auto">
        <div className="gothic-hud-card px-5 py-2.5 flex items-center gap-3 mb-4">
          <LanternEmblemSvg className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[0.14em] text-[#f2ba5a] whitespace-nowrap">
            LANTERN KEEPER
          </h1>
        </div>

        <p className="text-sm sm:text-base text-[#d2cdde] tracking-wide text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          Platformer where light is your health
        </p>

        {/* Primary Menu Actions (<= 3 actions) */}
        <div className="mt-7 flex flex-col gap-3 w-64">
          <button
            type="button"
            data-start="true"
            onMouseEnter={() => setSelected(0)}
            onClick={(e) => {
              e.currentTarget.blur();
              onStartSurvival();
            }}
            className={`w-full py-3 px-6 text-sm font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
              selected === 0
                ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed] shadow-[0_0_24px_rgba(201,116,22,0.5)]'
                : 'bg-[#0e1019]/92 border-[#6e5429] text-[#e8e1d5] hover:border-[#f2c46d]'
            }`}
          >
            SURVIVAL
          </button>

          <button
            type="button"
            onMouseEnter={() => setSelected(1)}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLevels();
            }}
            className={`w-full py-3 px-6 text-sm font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
              selected === 1
                ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed] shadow-[0_0_24px_rgba(201,116,22,0.5)]'
                : 'bg-[#0e1019]/92 border-[#6e5429] text-[#e8e1d5] hover:border-[#f2c46d]'
            }`}
          >
            LEVELS
          </button>

          <button
            type="button"
            onMouseEnter={() => setSelected(2)}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className={`w-full py-2.5 px-6 text-xs font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
              selected === 2
                ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed] shadow-[0_0_24px_rgba(201,116,22,0.5)]'
                : 'bg-[#0e1019]/92 border-[#544631] text-[#c7c0b4] hover:border-[#f2c46d]'
            }`}
          >
            SETTINGS
          </button>
        </div>

        {bestSurvival > 0 && (
          <div className="mt-4 text-xs font-mono-num tracking-wider text-[#e0b86b] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            Best Survival {formatTime(bestSurvival)}
          </div>
        )}
      </div>

      {/* Single flat, borderless control hint */}
      <div className="text-xs sm:text-sm text-[#bab5c7] tracking-wider text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)]">
        ARROWS / A D Move · SPACE / W Jump · DOWN / S Crouch · P / ESC Pause · R Restart
      </div>
    </div>
  );
}
