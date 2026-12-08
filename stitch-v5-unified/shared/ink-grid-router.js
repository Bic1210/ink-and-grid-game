export const DESKTOP_ROUTES = {
  world_hub: '../ink_grid_world_hub_desktop/code.html',
  daily_atelier: '../ink_grid_the_daily_atelier_desktop/code.html',
  daily_archive: '../ink_grid_daily_puzzle_archive_desktop/code.html',
  solo_courtyard: '../ink_grid_solo_journey_chapter_courtyard/code.html',
  solo_toytown: '../ink_grid_solo_journey_whimsical_toy_town/code.html',
  multiplayer_lobby: '../ink_grid_multiplayer_room_lobby_desktop/code.html',
  coop_nonogram: '../ink_grid_co_op_nonogram_pavilion_edition/code.html',
  coop_portal: '../ink_grid_co_op_nonogram_portal_transition/code.html',
  exhibition_folio: '../ink_grid_exhibition_folio_completed/code.html',
  community_world: '../ink_grid_community_world_desktop/code.html',
  architect_studio: '../ink_grid_architect_s_studio_desktop/code.html',
};

export const MOBILE_ROUTES = {
  world_hub: '../ink_grid_the_daily_atelier_mobile/code.html',
  daily_atelier: '../ink_grid_the_daily_atelier_mobile/code.html',
  daily_archive: '../ink_grid_daily_puzzle_archive_mobile/code.html',
  solo_courtyard: '../ink_grid_solo_journey_mobile_whimsical_toy_town/code.html',
  solo_toytown: '../ink_grid_solo_journey_mobile_whimsical_toy_town/code.html',
  multiplayer_lobby: '../ink_grid_multiplayer_room_lobby_desktop/code.html',
  coop_nonogram: '../ink_grid_co_op_nonogram_mobile_pavilion_edition/code.html',
  coop_portal: '../ink_grid_co_op_nonogram_mobile_pavilion_edition/code.html',
  exhibition_folio: '../ink_grid_exhibition_folio_mobile/code.html',
  community_world: '../ink_grid_community_world_mobile/code.html',
  architect_studio: '../ink_grid_architect_s_studio_desktop/code.html',
};

export function go(routes, key, statePatch = {}) {
  Object.entries(statePatch).forEach(([k, v]) => localStorage.setItem('inkgrid_' + k, String(v)));
  if (routes[key]) window.location.href = routes[key];
}

function bindByText(selector, pattern, handler) {
  document.querySelectorAll(selector).forEach((el) => {
    if (pattern.test((el.textContent || '').trim())) {
      el.style.cursor = 'pointer';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        handler(el);
      });
    }
  });
}

export function initInkGridNavigation(pageKey, isMobile, threeCtrl) {
  const routes = isMobile ? MOBILE_ROUTES : DESKTOP_ROUTES;

  // Global top-nav & brand logo links
  bindByText('a, button', /^INK\s*&\s*GRID$/i, () => go(routes, 'world_hub'));
  bindByText('nav a, header a, nav button, header button', /^EXHIBITION$/i, () => go(routes, 'world_hub'));
  bindByText('nav a, header a, nav button, header button', /^DAILY ATELIER$/i, () => go(routes, 'daily_atelier'));
  bindByText('nav a, header a, nav button, header button', /^SOLO JOURNEY$/i, () => go(routes, 'solo_courtyard'));
  bindByText('nav a, header a, nav button, header button', /^COMMUNITY$/i, () => go(routes, 'community_world'));
  bindByText('nav a, header a, nav button, header button', /^STUDIO$/i, () => go(routes, 'architect_studio'));
  bindByText('nav a, header a, nav button, header button', /^MULTIPLAYER$/i, () => go(routes, 'multiplayer_lobby'));
  bindByText('button, a', /Daily Archive|View Archive/i, () => go(routes, 'daily_archive'));

  // Grid/menu icon buttons
  document.querySelectorAll('header button, nav button').forEach((btn) => {
    const txt = (btn.textContent || '').trim();
    if (txt === 'grid_view' || txt === 'apps' || txt === 'calendar_month') {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        go(routes, txt === 'calendar_month' ? 'daily_archive' : 'world_hub');
      });
    }
  });

  if (pageKey === 'world_hub') {
    const modeRoutes = ['daily_atelier', 'multiplayer_lobby', 'solo_courtyard', 'community_world', 'architect_studio'];
    const buildingNames = ['House_StripedGable', 'Pavilion_RoundedArch', 'House_ModularBlock', 'Village_Connected', 'Tower_Whimsical'];
    let activeIdx = 0;

    const modeButtons = [...document.querySelectorAll('footer button, [data-mode], button')].filter((b) =>
      /Daily|Multiplayer|Solo|Community|Studio/i.test((b.textContent || '').trim())
    );
    modeButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        activeIdx = idx % modeRoutes.length;
        if (threeCtrl) threeCtrl.setHighlight(buildingNames[activeIdx]);
      });
    });

    bindByText('button, a', /^Enter/i, () => {
      go(routes, modeRoutes[activeIdx] || 'daily_atelier');
    });
  }

  if (pageKey === 'daily_atelier') {
    bindByText('button, a', /Play Today's Puzzle|Continue Puzzle/i, () => go(routes, 'coop_nonogram', { mode: 'daily' }));
    bindByText('button, a', /Share Discovery/i, () => go(routes, 'exhibition_folio', { mode: 'daily' }));
    bindByText('button, a', /Play Together/i, () => go(routes, 'multiplayer_lobby', { mode: 'coop' }));
    bindByText('button', /Unopened/i, () => threeCtrl && threeCtrl.setState('unopened'));
    bindByText('button', /In Progress/i, () => threeCtrl && threeCtrl.setState('progress'));
    bindByText('button', /Completed/i, () => threeCtrl && threeCtrl.setState('completed'));
  }

  if (pageKey === 'daily_archive') {
    bindByText('button, a', /^Play|^Resume|^Replay/i, () => go(routes, 'coop_nonogram', { mode: 'archive' }));
    bindByText('button, a', /Daily Atelier/i, () => go(routes, 'daily_atelier'));
  }

  if (pageKey === 'solo_courtyard') {
    const chNames = ['Chapter_01', 'Chapter_02', 'Chapter_03', 'Chapter_04', 'Chapter_05'];
    document.querySelectorAll('button').forEach((b) => {
      const m = (b.textContent || '').match(/CH\.(\d)/i);
      if (m && threeCtrl) {
        b.addEventListener('click', () => threeCtrl.setHighlight(chNames[Number(m[1]) - 1]));
      }
    });
    bindByText('button, a', /^Continue/i, () => go(routes, 'solo_toytown', { mode: 'solo' }));
  }

  if (pageKey === 'solo_toytown') {
    document.querySelectorAll('button').forEach((b) => {
      const t = (b.textContent || '').trim();
      if (/^[1-8]$/.test(t) && threeCtrl) {
        b.addEventListener('click', () => threeCtrl.movePawnTo(Number(t) - 1));
      }
    });
    bindByText('button, a', /^Play Level|^Play$/i, () => go(routes, 'coop_nonogram', { mode: 'solo' }));
  }

  if (pageKey === 'multiplayer_lobby') {
    bindByText('button, a', /START CO-OP SESSION/i, () => go(routes, 'coop_nonogram', { mode: 'coop' }));
    bindByText('button, a', /LEAVE ROOM/i, () => go(routes, 'world_hub'));
  }

  if (pageKey === 'coop_nonogram' || pageKey === 'coop_portal') {
    document.querySelectorAll('header button, nav button').forEach((btn) => {
      if (/pause/i.test(btn.textContent || '')) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          go(routes, isMobile ? 'daily_atelier' : 'multiplayer_lobby');
        });
      }
    });
    // Also watch progress bar / completion text for 100% auto-transition to Exhibition Folio
    const checkWin = setInterval(() => {
      const bodyText = document.body.innerText || '';
      if (/\b100%\b/.test(bodyText) && !window.__inkGridWinTriggered) {
        window.__inkGridWinTriggered = true;
        setTimeout(() => go(routes, 'exhibition_folio'), 650);
        clearInterval(checkWin);
      }
    }, 500);
  }

  if (pageKey === 'exhibition_folio') {
    bindByText('button, a', /Play Again|New Room|Multiplayer/i, () => go(routes, 'multiplayer_lobby'));
    bindByText('button, a', /Return to Hub|Back to Hub|World Hub/i, () => go(routes, 'world_hub'));
    bindByText('button, a', /Archive|Calendar/i, () => go(routes, 'daily_archive'));
  }

  if (pageKey === 'community_world') {
    bindByText('button, a', /Play Exhibit|^Play$/i, () => go(routes, 'coop_nonogram', { mode: 'community' }));
    bindByText('button, a', /Create in Studio/i, () => go(routes, 'architect_studio'));
  }
}
