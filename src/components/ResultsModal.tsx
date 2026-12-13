import React, { useEffect, useState } from 'react';
import type { ResultInfo } from '../game/types';
import { StarIconSvg } from './LanternIcons';

interface ResultsModalProps {
  result: ResultInfo;
  onNextLevel: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ResultsModal({
  result,
  onNextLevel,
  onRestart,
  onMenu,
}: ResultsModalProps) {
  const hasNext = result.kind === 'won' && !result.lastLevel;
  const actions = hasNext
    ? [
        { label: 'NEXT LEVEL', fn: onNextLevel, isStart: true },
        { label: 'REPLAY', fn: onRestart, isStart: false },
        { label: 'MENU', fn: onMenu, isStart: false },
      ]
    : [
        {
          label: result.kind === 'won' ? 'REPLAY' : 'RETRY',
          fn: onRestart,
          isStart: true,
        },
        { label: 'MENU', fn: onMenu, isStart: false },
      ];

  const [sel, setSel] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onRestart();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onMenu();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSel((s) => (s - 1 + actions.length) % actions.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSel((s) => (s + 1) % actions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        actions[sel]?.fn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sel, actions, onRestart, onMenu]);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/68 px-4 z-20"
      role="dialog"
      aria-modal="true"
      aria-label="Run Results"
    >
      <div className="w-full max-w-md gothic-panel p-7 text-center">
        {result.kind === 'won' && (
          <>
            <h2 className="font-display text-2xl font-bold tracking-[0.1em] text-[#7ee896]">
              {result.lastLevel ? 'ALL LEVELS COMPLETE!' : 'LEVEL COMPLETE'}
            </h2>
            <p className="mt-1 text-xs text-[#aba395] uppercase tracking-widest">
              {result.levelName}
            </p>

            <div className="flex items-center justify-center gap-4 my-5">
              {[0, 1, 2].map((i) => (
                <StarIconSvg
                  key={i}
                  filled={i < result.stars}
                  className="w-10 h-10"
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 my-4">
              <div className="bg-[#141724] border border-[#4a3a22] py-2.5 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  TIME
                </div>
                <div className="font-mono-num text-base font-bold text-[#f2ece1] mt-0.5">
                  {formatClock(result.seconds)}
                </div>
              </div>
              <div className="bg-[#141724] border border-[#4a3a22] py-2.5 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  OIL LEFT
                </div>
                <div className="font-mono-num text-base font-bold text-[#f2ba5a] mt-0.5">
                  {result.oilPercent}%
                </div>
              </div>
              <div className="bg-[#141724] border border-[#4a3a22] py-2.5 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  DROPS
                </div>
                <div className="font-mono-num text-base font-bold text-[#f2ece1] mt-0.5">
                  {result.dropsGot} / {result.dropsTotal}
                </div>
              </div>
            </div>
          </>
        )}

        {result.kind === 'lost' && (
          <>
            <h2 className="font-display text-2xl font-bold tracking-[0.1em] text-[#f27457]">
              YOUR LANTERN WENT OUT
            </h2>
            <div className="grid grid-cols-2 gap-3 my-5">
              <div className="bg-[#141724] border border-[#4a3a22] py-3 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  TIME
                </div>
                <div className="font-mono-num text-lg font-bold text-[#f2ece1] mt-0.5">
                  {formatClock(result.seconds)}
                </div>
              </div>
              <div className="bg-[#141724] border border-[#4a3a22] py-3 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  OIL DROPS
                </div>
                <div className="font-mono-num text-lg font-bold text-[#f2ece1] mt-0.5">
                  {result.dropsGot} / {result.dropsTotal}
                </div>
              </div>
            </div>
            <p className="text-xs text-[#aba395] mb-5">
              Tip: oil drops refill the lantern, and light freezes the shadows.
            </p>
          </>
        )}

        {result.kind === 'survival' && (
          <>
            <h2 className="font-display text-2xl font-bold tracking-[0.1em] text-[#f29157]">
              YOU SURVIVED {formatClock(result.seconds)}
            </h2>
            {result.newBest ? (
              <div className="mt-2 text-sm font-bold tracking-widest text-[#ffd940]">
                NEW BEST TIME!
              </div>
            ) : (
              <div className="mt-2 text-xs font-mono-num text-[#c7bfb0]">
                Best time: {formatClock(result.best)}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 my-5">
              <div className="bg-[#141724] border border-[#4a3a22] py-3 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  DANGER REACHED
                </div>
                <div className="font-mono-num text-lg font-bold text-[#f2ece1] mt-0.5">
                  {result.danger}
                </div>
              </div>
              <div className="bg-[#141724] border border-[#4a3a22] py-3 px-2">
                <div className="text-[10px] tracking-widest text-[#9c9281] uppercase">
                  OIL COLLECTED
                </div>
                <div className="font-mono-num text-lg font-bold text-[#f2ece1] mt-0.5">
                  {result.dropsGot}
                </div>
              </div>
            </div>
            <p className="text-xs text-[#aba395] mb-5">
              Tip: hold your light on a shadow for 4 seconds to dissolve it.
            </p>
          </>
        )}

        <div className="flex items-center justify-center gap-3 mt-2">
          {actions.map((act, idx) => (
            <button
              key={act.label}
              type="button"
              data-start={act.isStart ? 'true' : undefined}
              onMouseEnter={() => setSel(idx)}
              onClick={(e) => {
                e.currentTarget.blur();
                act.fn();
              }}
              className={`flex-1 py-2.5 px-3 text-xs sm:text-sm font-bold tracking-[0.1em] uppercase border transition-colors cursor-pointer ${
                sel === idx
                  ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed]'
                  : 'bg-[#141724] border-[#594423] text-[#e8e1d5] hover:border-[#f2c46d]'
              }`}
            >
              {act.label}
            </button>
          ))}
        </div>

        <div className="mt-4 text-[11px] text-[#8a8274]">
          ARROWS + ENTER · R retry · ESC menu
        </div>
      </div>
    </div>
  );
}
