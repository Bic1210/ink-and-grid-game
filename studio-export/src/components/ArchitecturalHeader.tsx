import React from 'react';
import { ScreenId } from '../types/game';

interface NavItem {
  label: string;
  target: ScreenId;
  activeFor: ScreenId[];
}

interface ArchitecturalHeaderProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  statusText: string;
  statusIcon?: string;
  navItems?: NavItem[];
}

const DEFAULT_NAV: NavItem[] = [
  { label: 'EXHIBITION', target: 'world-hub', activeFor: ['world-hub', 'exhibition-folio'] },
  { label: 'DAILY ATELIER', target: 'daily-atelier', activeFor: ['daily-atelier', 'daily-archive'] },
  { label: 'SOLO JOURNEY', target: 'solo-courtyard', activeFor: ['solo-courtyard', 'solo-toytown'] },
  { label: 'CO-OP LIVE', target: 'multiplayer-lobby', activeFor: ['multiplayer-lobby'] },
  { label: 'COMMUNITY', target: 'community-world', activeFor: ['community-world'] },
  { label: 'STUDIO', target: 'architect-studio', activeFor: ['architect-studio'] },
];

export const ArchitecturalHeader: React.FC<ArchitecturalHeaderProps> = ({
  currentScreen,
  onNavigate,
  onOpenSettings,
  statusText,
  statusIcon,
  navItems = DEFAULT_NAV,
}) => {
  return (
    <header className="relative z-20 w-full bg-light-surface border-b-2 border-ink-charcoal">
      <div className="flex justify-between items-stretch w-full px-gutter-lg max-w-[1440px] mx-auto">
        <div className="flex items-center gap-gutter-xl py-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('world-hub')}
            className="flex items-center gap-gutter-sm font-headline text-headline-md text-ink-charcoal tracking-tight whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="9" height="9" rx="2" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2" />
              <rect x="13" y="2" width="9" height="9" rx="2" fill="#F0B429" stroke="#1E1B15" strokeWidth="2" />
              <rect x="2" y="13" width="9" height="9" rx="2" fill="#D95932" stroke="#1E1B15" strokeWidth="2" />
              <rect x="13" y="13" width="9" height="9" rx="2" fill="#1E1B15" stroke="#1E1B15" strokeWidth="2" />
            </svg>
            <span>INK &amp; GRID</span>
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-gutter-lg border-l-2 border-ink-charcoal pl-gutter-xl"
          >
            {navItems.map((item) => {
              const isActive = item.activeFor.includes(currentScreen);
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className={`font-mono text-mono-sm uppercase whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
                    isActive
                      ? 'text-light-primary border-b-2 border-light-primary pb-0.5'
                      : 'text-light-on-surface-variant hover:text-ink-charcoal'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-stretch border-l-2 border-ink-charcoal shrink-0">
          <span className="hidden sm:flex items-center gap-gutter-xs px-gutter-md bg-light-mustard-container text-light-on-mustard-container font-mono text-mono-sm uppercase border-r-2 border-ink-charcoal tabular-nums whitespace-nowrap">
            {statusIcon && (
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {statusIcon}
              </span>
            )}
            <span>{statusText}</span>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('world-hub')}
            aria-label="Return to World Courtyard"
            title="World Hub"
            className="inline-flex items-center justify-center px-gutter-md bg-light-surface-container-lowest text-ink-charcoal hover:bg-light-surface-container border-r-2 border-ink-charcoal transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              grid_view
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="inline-flex items-center justify-center px-gutter-md bg-light-surface-container-lowest text-ink-charcoal hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              tune
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
