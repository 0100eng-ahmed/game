import React, { useEffect, useState } from 'react';
import { LEVEL_COUNT } from '../game/config';
import { LEVEL_NAMES } from '../game/levels';
import type { ProgressData } from '../game/types';
import { StarIconSvg } from './LanternIcons';

interface LevelSelectScreenProps {
  progress: ProgressData;
  onSelectLevel: (level: number) => void;
  onUnlockAll: () => void;
  onBack: () => void;
}

const COLS = 5;

export function LevelSelectScreen({
  progress,
  onSelectLevel,
  onUnlockAll,
  onBack,
}: LevelSelectScreenProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(() =>
    Math.max(0, Math.min(LEVEL_COUNT - 1, progress.unlocked - 1))
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        onUnlockAll();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedIdx((i) => (i % COLS < COLS - 1 ? i + 1 : i));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedIdx((i) => (i % COLS > 0 ? i - 1 : i));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (i + COLS < LEVEL_COUNT ? i + COLS : i));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (i - COLS >= 0 ? i - COLS : i));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const lvl = selectedIdx + 1;
        if (lvl <= progress.unlocked) {
          onSelectLevel(lvl);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIdx, progress.unlocked, onSelectLevel, onUnlockAll, onBack]);

  const highlightedLevel = selectedIdx + 1;
  const isHighlightedUnlocked = highlightedLevel <= progress.unlocked;

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 bg-[#05070e]/82">
      <div className="w-full max-w-2xl gothic-panel p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2 mb-6">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onBack();
            }}
            className="px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#141724] border border-[#6e5429] text-[#e8e1d5] hover:border-[#f2c46d] cursor-pointer whitespace-nowrap"
          >
            Back [ESC]
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-bold tracking-[0.12em] text-[#f2ba5a] text-center">
            SELECT LEVEL
          </h2>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onUnlockAll();
            }}
            className="px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#141724] border border-[#544631] text-[#b5ae9f] hover:text-[#fff9ed] hover:border-[#f2c46d] cursor-pointer whitespace-nowrap"
            title="Unlock all levels for testing (U)"
          >
            Unlock All [U]
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
          {Array.from({ length: LEVEL_COUNT }, (_, i) => {
            const lvl = i + 1;
            const unlocked = lvl <= progress.unlocked;
            const done = progress.done[lvl];
            const stars = progress.stars[lvl] ?? 0;
            const isSel = i === selectedIdx;

            return (
              <button
                key={lvl}
                type="button"
                disabled={!unlocked}
                onMouseEnter={() => setSelectedIdx(i)}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (unlocked) onSelectLevel(lvl);
                }}
                aria-label={
                  unlocked
                    ? `Level ${lvl}: ${LEVEL_NAMES[i]}`
                    : `Level ${lvl} locked`
                }
                className={`h-24 flex flex-col items-center justify-center border transition-colors ${
                  unlocked
                    ? isSel
                      ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed] cursor-pointer shadow-[0_0_16px_rgba(201,116,22,0.4)]'
                      : 'bg-[#161926] border-[#6e5429] text-[#efe8da] hover:border-[#f2c46d] cursor-pointer'
                    : isSel
                      ? 'bg-[#10121b] border-[#a87c3b] text-[#6d6a78] cursor-not-allowed'
                      : 'bg-[#0d0f17] border-[#2c2f3f] text-[#555766] cursor-not-allowed'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="font-mono-num text-2xl font-bold">
                      {lvl}
                    </span>
                    <div className="flex items-center gap-1 mt-1.5 h-5">
                      {done ? (
                        [0, 1, 2].map((s) => (
                          <StarIconSvg
                            key={s}
                            filled={s < stars}
                            className="w-4 h-4"
                          />
                        ))
                      ) : (
                        <span className="text-[10px] uppercase tracking-wider opacity-80">
                          Ready
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <span className="text-xs font-semibold tracking-widest uppercase">
                    LOCKED
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 text-center">
          <div className="text-base font-medium text-[#f2ece1]">
            {isHighlightedUnlocked
              ? `${highlightedLevel} — ${LEVEL_NAMES[selectedIdx]}`
              : `Locked — finish level ${selectedIdx} first`}
          </div>
          <div className="mt-2 text-xs text-[#9c968b] tracking-wide">
            ARROWS + ENTER or mouse · ESC Back · U Unlock All
          </div>
        </div>
      </div>
    </div>
  );
}
