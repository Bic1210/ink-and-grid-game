import { Ssem3DStage } from '../components/Ssem3DStage';
import React, { useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { LOBBY_EXHIBITS } from '../data/puzzles';
import { LobbyExhibit, LobbyRuleset, ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';

interface MultiplayerLobbyScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  selectedExhibitId: LobbyExhibit['id'];
  onSelectExhibit: (id: LobbyExhibit['id']) => void;
  ruleset: LobbyRuleset;
  onChangeRuleset: (next: LobbyRuleset) => void;
  onStartCoopSession: (exhibit: LobbyExhibit, ruleset: LobbyRuleset) => void;
}

export const MultiplayerLobbyScreen: React.FC<MultiplayerLobbyScreenProps> = ({
  onNavigate,
  onOpenSettings,
  selectedExhibitId,
  onSelectExhibit,
  ruleset,
  onChangeRuleset,
  onStartCoopSession,
}) => {
  const [copied, setCopied] = useState(false);
  const [leoReady, setLeoReady] = useState(false);

  const selectedExhibit =
    LOBBY_EXHIBITS.find((e) => e.id === selectedExhibitId) || LOBBY_EXHIBITS[0];

  const handleCopyCode = () => {
    soundFX.playSelect();
    if (navigator.clipboard) {
      navigator.clipboard.writeText('ARCH-482').catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="multiplayer-lobby"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText="ROOM #482"
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex items-stretch justify-center">
        <div className="w-full border-2 border-ink-charcoal bg-light-surface-container-lowest shadow-[6px_6px_0px_0px_#1E1B15] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Left Main Column: Room Header + Dominant 3D Character Table */}
          <section className="min-w-0 bg-light-surface-container-low border-b-2 lg:border-b-0 lg:border-r-2 border-ink-charcoal p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <span className="font-mono text-mono-sm uppercase text-light-primary block mb-1">
                  MULTIPLAYER PAVILION · 4P CO-OP
                </span>
                <h1 className="font-display text-headline-lg text-ink-charcoal">
                  Room #482 — The Twin Portals
                </h1>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-mustard-container text-light-on-mustard-container border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span className="font-mono text-mono-sm uppercase">
                  {copied ? 'COPIED!' : 'ARCH-482'}
                </span>
              </button>
            </div>

            {/* Dominant Interactive 3D Character Table */}
            <div className="relative flex-1 flex items-center justify-center min-h-[380px] sm:min-h-[430px] overflow-visible">
              <Ssem3DStage
                sceneId="lobby"
                className="h-[380px] sm:h-[430px]"
                onSelect={(name) => {
                  if (name === 'Figure_P3') {
                    soundFX.playSelect();
                    setLeoReady((prev) => !prev);
                  }
                }}
                labels={[
                  {
                    targetName: 'Figure_P1',
                    text: 'Aria (You)',
                    badge: 'P1',
                    colorHex: '#1844B8',
                    status: 'READY',
                    statusTone: 'ready',
                  },
                  {
                    targetName: 'Figure_P2',
                    text: 'Kai',
                    badge: 'P2',
                    colorHex: '#D85A32',
                    status: 'READY',
                    statusTone: 'ready',
                  },
                  {
                    targetName: 'Figure_P4',
                    text: 'Mina',
                    badge: 'P3',
                    colorHex: '#6F9D95',
                    status: 'READY',
                    statusTone: 'ready',
                  },
                  {
                    targetName: 'Figure_P3',
                    text: 'Leo',
                    badge: 'P4',
                    colorHex: '#DFC662',
                    status: leoReady ? 'READY' : 'JOINED',
                    statusTone: leoReady ? 'ready' : 'joined',
                  },
                ]}
              />
            </div>

            {/* Selected Exhibit Preview Strip */}
            <div className="bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-md p-gutter-md flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 bg-sage-green border-2 border-ink-charcoal flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md text-light-on-tertiary" aria-hidden="true">
                    architecture
                  </span>
                </div>
                <div>
                  <span className="font-mono text-mono-sm text-light-primary uppercase block">
                    {selectedExhibit.tag}
                  </span>
                  <h3 className="font-headline text-headline-md text-ink-charcoal">
                    {selectedExhibit.title}
                  </h3>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-mono-sm text-light-on-surface-variant block">
                  DIFFICULTY
                </span>
                <span className="font-body text-label-lg text-ink-charcoal">
                  {selectedExhibit.diffLabel}
                </span>
              </div>
            </div>
          </section>

          {/* Right Compact Sidebar (320px): Exhibit Selector & Room Rules */}
          <section className="bg-light-surface-container-lowest p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div>
                <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant block mb-gutter-sm">
                  CHOOSE EXHIBIT
                </span>
                <div className="flex flex-col gap-gutter-sm" role="radiogroup" aria-label="Select Exhibit">
                  {LOBBY_EXHIBITS.map((exhibit) => {
                    const active = exhibit.id === selectedExhibit.id;
                    return (
                      <button
                        key={exhibit.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          soundFX.playSelect();
                          onSelectExhibit(exhibit.id);
                        }}
                        className={`w-full text-left p-gutter-md rounded border-2 flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'border-ink-charcoal bg-light-mustard-container text-light-on-mustard-container'
                            : 'border-light-outline-variant bg-light-surface-container-lowest text-ink-charcoal hover:border-ink-charcoal'
                        }`}
                      >
                        <div>
                          <span className="font-body text-title-md block">{exhibit.title}</span>
                          <span
                            className={`font-mono text-mono-sm ${
                              active ? 'text-light-on-mustard-container' : 'text-light-on-surface-variant'
                            }`}
                          >
                            {exhibit.sizeLabel} · {exhibit.diffLabel.toUpperCase()}
                          </span>
                        </div>
                        <span
                          className={`material-symbols-outlined text-title-md ${
                            active ? '' : 'text-light-on-surface-variant'
                          }`}
                          aria-hidden="true"
                        >
                          {active ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Room Ruleset */}
              <div className="border-t-2 border-ink-charcoal pt-gutter-md flex flex-col gap-gutter-sm">
                <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                  CO-OP RULESET
                </span>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-ink-charcoal">
                    Shared Logic Lens (3 charges)
                  </span>
                  <input
                    type="checkbox"
                    checked={ruleset.sharedLens}
                    onChange={(e) =>
                      onChangeRuleset({ ...ruleset, sharedLens: e.target.checked })
                    }
                    className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
                  />
                </label>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-ink-charcoal">
                    Live Teammate Cursors
                  </span>
                  <input
                    type="checkbox"
                    checked={ruleset.liveCursors}
                    onChange={(e) =>
                      onChangeRuleset({ ...ruleset, liveCursors: e.target.checked })
                    }
                    className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
                  />
                </label>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-ink-charcoal">
                    Auto-Cross Completed Lines
                  </span>
                  <input
                    type="checkbox"
                    checked={ruleset.autoCross}
                    onChange={(e) =>
                      onChangeRuleset({ ...ruleset, autoCross: e.target.checked })
                    }
                    className="w-5 h-5 rounded-sm border-2 border-ink-charcoal text-light-primary focus:ring-cobalt-blue"
                  />
                </label>
              </div>
            </div>

            {/* Launch & Leave Actions */}
            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  onStartCoopSession(selectedExhibit, ruleset);
                }}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span className="font-mono text-label-lg uppercase">START CO-OP SESSION →</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  onNavigate('world-hub');
                }}
                className="w-full inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span className="font-mono text-label-lg uppercase">LEAVE ROOM</span>
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
