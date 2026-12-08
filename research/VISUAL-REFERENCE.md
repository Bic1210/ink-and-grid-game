# Visual & Game UI Reference Research — INK & GRID

## 1. Primary Brand & Art Direction Reference: *SSEM FESTA Brand eXperience Design*
- **Source**: `https://www.behance.net/gallery/248980863/SSEM-FESTA-Brand-eXperience-Design` (Studio tanGiBle, for HANSSEM)
- **Local Reference Captures**:
  - [ssem-festa-hero.png](./references/ssem-festa-hero.png)
  - [ssem-festa-poster.png](./references/ssem-festa-poster.png)
  - [ssem-festa-cards-grid.png](./references/ssem-festa-cards-grid.png)

### Observed Design Breakdown
- **Art Direction & Visual Mood**: Tactile architectural-retail mood blending warm editorial restraint with festival energy. Frames clean studio-lit 3D miniature objects against matte paper textures and warm architectural interiors.
- **Typography**:
  - Heavy, tight-set geometric display type (`쌤페스타`) in solid black with bold uniform strokes.
  - Clean neo-grotesque kicker & tabular date numerals (`03.03 - 03.30`) centered above/below the headline.
  - Angular custom wordmark (`HANSSEM`) paired with structured, numbered white editorial grid sheets.
- **Color Palette**:
  - *Canvas / Paper*: Warm stone-cream off-white (`#DDD7CD`–`#E5DFD5`), crisp white (`#FFFFFF`) editorial sheets, deep black (`#000000`) presentation framing.
  - *Primary Anchor*: Vivid cobalt/royal blue (`#0038C8` / `#0A3CC4`) on the central twin-gable roof.
  - *Tactile Accents*: Terracotta orange (`#E85A24`), warm mustard (`#DFC662`), muted sage/mint teal (`#6F9D95`–`#8DB6AE`), and espresso/walnut brown (`#4A2E1B`).
- **Graphic Language**:
  - Dual-meaning central motif fusing typography with a twin-peak pitched **roof** silhouette.
  - Tactile 3D objects (house, side table, terrazzo arch, stepped block, ceramic lamp) casting soft directional shadows.
  - 2D extensions pairing flat color-blocked cards (minimal architectural doorway linework) with modular numbered white flyer grids and QR codes.
- **Composition, Motion & Hierarchy**:
  - Centered vertical poster axis with generous negative cream space; orbiting tilted 3D objects imply kinetic energy around a stable central architectural anchor.
  - Visual Hierarchy: (1) Display headline + cobalt-roofed house; (2) Orbiting 3D objects; (3) Tabular dates/kicker; (4) Grounding wordmark.

### Translation into Original INK & GRID Language
- Adopt warm stone-cream paper (`#EAE4D9`), cobalt focal anchors (`#1844B8`), terracotta highlights (`#D85A32`), sage transitions (`#6F9D95`), mustard cipher/DFA states (`#DFC662`), and espresso grounding (`#4A2E1B`).
- Create **original** isometric Nonogram architecture (twin-gable citadel, stepped courtyards, minimal DFA diagrams, numbered editorial folios)—never copying SSEM FESTA or HANSSEM assets.

---

## 2. Game UI & Multiplayer Taxonomy (Observed from Game UI Database)
- **Source**: `https://www.gameuidatabase.com/` (inspected Screen Patterns taxonomy before hitting Cloudflare security challenge on `scrn=181`).
- **Key Structural Patterns Applicable to INK & GRID**:
  1. **Title & Mode Entry (`scrn=1`, `scrn=2`, `scrn=4`)**: Keep primary entry (`Begin Journey` / `Continue`) visually dominant; separate difficulty or player-count selection cleanly without burying it in deep settings.
  2. **Multiplayer Lobby & Matchmaking (`scrn=181`, `scrn=182`, `scrn=186`, `scrn=196`, `scrn=199`)**:
     - Distinct separation between **Create Custom Game** (room code, board size, co-op rules), **Session/Party Player List** (compact slots showing handle + Ready state), **Friends Invite**, and **Matchmaking Search** (non-blocking top status pill).
  3. **In-Game Shared Board & Completion (`scrn=48`, `scrn=52`, `scrn=53`, `scrn=124`)**:
     - Board stays central; player presence uses lightweight color-coded markers that never obscure puzzle clues.
     - Post-game separates **Level Complete** reveal, **Results Stats**, **Daily/Streak Rewards**, and **Post-Game Next Action**.

---

## 3. Published Game UI Patterns (Observed from *Interface In Game*)
Inspected 4 released titles on `https://interfaceingame.com/`:

1. **Main Menu Framing & Focus (*Tricky Towers*)**
   - Asymmetric tile hierarchy over a full-bleed illustrated world backdrop: primary play modes (`LOCAL BATTLE`, `ONLINE BATTLE`, `SINGLE PLAYER`) take large focal tiles while secondary utilities (`SHOP`, `HELP`, `SETTINGS`) tuck into smaller edge tiles and `EXIT` sits isolated at the footer.
   - Focused selection uses high-contrast warm accent fill + corner brackets paired with a single bottom-right action prompt.

2. **Multiplayer Lobby, Room Creation, Invite & Matchmaking (*Tricky Towers*, *Brawl Stars*, *Northgard*)**
   - **Matchmaking**: Centered horizontal player slot cards (`WAITING FOR PLAYERS` + themed spinner), mode context anchored bottom-left, `INVITE FRIEND` & `BACK` anchored bottom-right.
   - **Custom Room / Party Presence**: Shareable `Team Code` (`XZJYTA3J`) + `LEAVE` top-right; party members appear in-scene with Ready/Not Ready pills, leader crown, and inline `+` / `INVITE` slots; dominant `PLAY` / `READY` CTA anchored bottom-right next to the selectable mode card.
   - **Strategy Room Setup (*Northgard*)**: Left mode navigation + clean translucent config form (`Game Settings`, `Advanced Options`, toggles) leaving 50%+ of the viewport open to the live 3D world backdrop.

3. **Shared Board, Completion & Timed Challenges (*Tricky Towers*, *Dr. Mario World*)**
   - **Completion Overlay**: Dimmed live board/towers remain visible behind the results modal, preserving spatial outcome context alongside a compact round/medal progress track.
   - **Puzzle HUD**: Top bar holds goal + progress + remaining moves; central puzzle grid stays cleanly separated from the bottom tool/powerup dock.
   - **Timed Rotation**: High-contrast countdown pill (`Time till change`), concise buff/rule rows, and dual bottom pill CTAs (`Secondary` vs `Primary`).
