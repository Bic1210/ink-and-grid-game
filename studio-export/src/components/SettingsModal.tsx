import React from 'react';
import { QualityTier, UserSettings } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onResetProgress,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-charcoal/50 p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-lg shadow-[6px_6px_0px_0px_#1E1B15] flex flex-col gap-gutter-md text-ink-charcoal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-ink-charcoal pb-gutter-sm">
          <div>
            <span className="font-mono text-mono-sm uppercase text-light-primary block">
              ATELIER PREFERENCES
            </span>
            <h2 id="settings-title" className="font-display text-headline-md text-ink-charcoal">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg border-2 border-ink-charcoal bg-light-surface-container-low hover:bg-light-mustard-container flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <label className="flex items-center justify-between p-gutter-sm rounded-lg bg-light-surface-container-low border border-ink-charcoal/20 cursor-pointer">
            <div>
              <span className="font-body text-title-md block">Tactile Sound Effects</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Subtle chimes on ink fill, clues, and completion.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) =>
                onUpdateSettings({ ...settings, soundEnabled: e.target.checked })
              }
              className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
            />
          </label>

          <label className="flex items-center justify-between p-gutter-sm rounded-lg bg-light-surface-container-low border border-ink-charcoal/20 cursor-pointer">
            <div>
              <span className="font-body text-title-md block">Auto-Cross Completed Lines</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Automatically mark empty cells when a row or column matches its clues.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoCrossLines}
              onChange={(e) =>
                onUpdateSettings({ ...settings, autoCrossLines: e.target.checked })
              }
              className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
            />
          </label>

          <label className="flex items-center justify-between p-gutter-sm rounded-lg bg-light-surface-container-low border border-ink-charcoal/20 cursor-pointer">
            <div>
              <span className="font-body text-title-md block">Row &amp; Column Crosshair</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Subtle highlight guide for hovered puzzle coordinates.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.highlightActiveLine}
              onChange={(e) =>
                onUpdateSettings({ ...settings, highlightActiveLine: e.target.checked })
              }
              className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
            />
          </label>

          <label className="flex items-center justify-between p-gutter-sm rounded-lg bg-light-surface-container-low border border-ink-charcoal/20 cursor-pointer">
            <div>
              <span className="font-body text-title-md block">Show Session Timer</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Display elapsed time in the gameplay header.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.showTimer}
              onChange={(e) =>
                onUpdateSettings({ ...settings, showTimer: e.target.checked })
              }
              className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
            />
          </label>

          <div className="p-gutter-sm rounded-lg bg-light-surface-container-low border border-ink-charcoal/20 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-body text-title-md">3D Scene Quality</span>
              <span className="font-mono text-[10px] uppercase text-light-on-surface-variant">
                ADAPTIVE ENGINE
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['high', 'balanced', 'performance', 'fallback'] as QualityTier[]).map((tier) => {
                const active = (settings.qualityTier || 'balanced') === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, qualityTier: tier })}
                    className={`py-1.5 px-1 rounded border border-ink-charcoal font-mono text-[10px] uppercase cursor-pointer transition-colors ${
                      active
                        ? 'bg-cobalt-blue text-light-on-primary shadow-[1px_1px_0px_0px_#1E1B15]'
                        : 'bg-light-surface-container-lowest text-ink-charcoal hover:bg-light-mustard-container'
                    }`}
                  >
                    {tier === 'performance' ? 'PERF' : tier}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t-2 border-ink-charcoal/20">
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              onClose();
            }}
            className="px-gutter-md py-gutter-sm rounded-lg border-2 border-ink-charcoal bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm uppercase hover:opacity-90 cursor-pointer"
          >
            Reset Saved Data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-sm rounded-lg border-2 border-ink-charcoal bg-light-primary text-light-on-primary font-body text-label-lg shadow-[3px_3px_0px_0px_#1E1B15] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
