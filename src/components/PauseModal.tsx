import React, { useEffect, useState } from 'react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMenu: () => void;
}

const CONTROLS: ReadonlyArray<{ label: string; keys: string }> = [
  { label: 'MOVE', keys: 'ARROWS / A D' },
  { label: 'JUMP', keys: 'SPACE / W' },
  { label: 'CROUCH', keys: 'DOWN / S' },
  { label: 'RESTART', keys: 'R' },
  { label: 'RESUME', keys: 'P / ESC' },
];

export function PauseModal({
  onResume,
  onRestart,
  onOpenSettings,
  onMenu,
}: PauseModalProps) {
  const [sel, setSel] = useState(0);

  const actions = [
    { label: 'RESUME', fn: onResume },
    { label: 'RESTART', fn: onRestart },
    { label: 'SETTINGS', fn: onOpenSettings },
    { label: 'MAIN MENU', fn: onMenu },
  ];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        onResume();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onRestart();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSel((s) => (s + actions.length - 1) % actions.length);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSel((s) => (s + 1) % actions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        actions[sel]?.fn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sel, actions, onResume, onRestart]);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/70 px-4 z-20"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="w-full max-w-sm gothic-panel p-7">
        <h2 className="font-display text-2xl font-bold tracking-[0.14em] text-[#f2ba5a] text-center mb-6">
          PAUSED
        </h2>

        <div className="flex flex-col gap-2.5">
          {actions.map((act, idx) => (
            <button
              key={act.label}
              type="button"
              onMouseEnter={() => setSel(idx)}
              onClick={(e) => {
                e.currentTarget.blur();
                act.fn();
              }}
              className={`w-full py-2.5 px-4 text-sm font-bold tracking-[0.12em] uppercase border transition-colors cursor-pointer ${
                sel === idx
                  ? 'bg-[#c97416] border-[#f2c46d] text-[#fff9ed]'
                  : 'bg-[#141724] border-[#594423] text-[#e8e1d5] hover:border-[#f2c46d]'
              }`}
            >
              {act.label}
            </button>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-[#2b2a36]">
          <div className="text-[11px] font-bold tracking-[0.14em] text-[#9e937f] uppercase mb-2.5">
            CONTROLS
          </div>
          <div className="flex flex-col gap-2">
            {CONTROLS.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-[#d4cdbf]">{c.label}</span>
                <span className="px-2 py-0.5 bg-[#191d2b] border border-[#594423] text-[#f2ece1] font-mono-num text-[11px]">
                  {c.keys}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
