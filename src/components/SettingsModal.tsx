import React, { useEffect } from 'react';
import type { GameSettings } from '../game/settings';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggle = (key: keyof GameSettings) => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/72 px-4 z-30"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="w-full max-w-sm gothic-panel p-7">
        <h2 className="font-display text-2xl font-bold tracking-[0.14em] text-[#f2ba5a] text-center mb-6">
          SETTINGS
        </h2>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => toggle('muted')}
            className="w-full flex items-center justify-between py-2.5 px-4 bg-[#141724] border border-[#594423] hover:border-[#f2c46d] text-sm text-[#e8e1d5] cursor-pointer"
          >
            <span>Sound Effects</span>
            <span
              className={`font-mono-num text-xs font-bold ${
                !settings.muted ? 'text-[#7ee896]' : 'text-[#9c9281]'
              }`}
            >
              {!settings.muted ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggle('atmosphericFx')}
            className="w-full flex items-center justify-between py-2.5 px-4 bg-[#141724] border border-[#594423] hover:border-[#f2c46d] text-sm text-[#e8e1d5] cursor-pointer"
          >
            <span>Atmospheric Fog &amp; Embers</span>
            <span
              className={`font-mono-num text-xs font-bold ${
                settings.atmosphericFx ? 'text-[#7ee896]' : 'text-[#9c9281]'
              }`}
            >
              {settings.atmosphericFx ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggle('screenShake')}
            className="w-full flex items-center justify-between py-2.5 px-4 bg-[#141724] border border-[#594423] hover:border-[#f2c46d] text-sm text-[#e8e1d5] cursor-pointer"
          >
            <span>Impact Screen Shake</span>
            <span
              className={`font-mono-num text-xs font-bold ${
                settings.screenShake ? 'text-[#7ee896]' : 'text-[#9c9281]'
              }`}
            >
              {settings.screenShake ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          className="mt-6 w-full py-2.5 px-4 bg-[#c97416] border border-[#f2c46d] text-[#fff9ed] text-sm font-bold tracking-[0.14em] uppercase cursor-pointer"
        >
          DONE
        </button>
      </div>
    </div>
  );
}
