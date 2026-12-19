import { AlleyPawsGame } from './game';
import { buildRankedLeaderboard, formatSurvivalTime } from './leaderboard';
import { LEVELS, THREE_STAR_TIME_LIMIT } from './levelData';
import { CAT_HATS, CAT_TRAILS, MARKET_UPGRADES } from './market';
import { CAT_SKINS } from './skins';
import { CatHatDef, CatSkinDef, GameState, LeaderboardSortBy, MarketUpgradeDef, StarResult } from './types';

function formatTime(sec: number): string {
  return formatSurvivalTime(sec);
}

function buildHatPreviewSvg(hat: CatHatDef): string {
  if (hat.id === 'sailor_cap') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <ellipse cx="32" cy="40" rx="22" ry="7" fill="${hat.swatchSecondary}"/>
      <path d="M14 36 L18 18 Q32 12 46 18 L50 36 Z" fill="${hat.swatchPrimary}" stroke="#c8d4e6" stroke-width="1.5"/>
      <rect x="16" y="32" width="32" height="7" rx="3" fill="${hat.swatchSecondary}"/>
      <polygon points="32,20 36,26 32,31 28,26" fill="${hat.swatchAccent}"/>
    </svg>`;
  }
  if (hat.id === 'fish_beanie') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <circle cx="32" cy="14" r="7" fill="${hat.swatchAccent}"/>
      <path d="M14 42 C14 22 22 16 32 16 C42 16 50 22 50 42 Z" fill="${hat.swatchPrimary}"/>
      <rect x="12" y="38" width="40" height="10" rx="5" fill="${hat.swatchSecondary}"/>
      <path d="M22 22 L20 38 M32 18 L32 38 M42 22 L44 38" stroke="rgba(0,0,0,0.18)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  if (hat.id === 'chef_toque') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <circle cx="22" cy="24" r="10" fill="${hat.swatchPrimary}"/>
      <circle cx="32" cy="19" r="12" fill="${hat.swatchPrimary}"/>
      <circle cx="42" cy="24" r="10" fill="${hat.swatchPrimary}"/>
      <rect x="17" y="28" width="30" height="18" rx="3" fill="${hat.swatchPrimary}"/>
      <rect x="17" y="38" width="30" height="6" rx="2" fill="${hat.swatchSecondary}"/>
    </svg>`;
  }
  if (hat.id === 'wizard_hat') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <ellipse cx="32" cy="46" rx="25" ry="7" fill="${hat.swatchPrimary}"/>
      <polygon points="18,45 34,10 46,45" fill="${hat.swatchPrimary}"/>
      <rect x="20" y="38" width="24" height="6" rx="2" fill="${hat.swatchSecondary}"/>
      <polygon points="32,24 34,29 39,29 35,32 36,37 32,34 28,37 29,32 25,29 30,29" fill="${hat.swatchAccent}"/>
    </svg>`;
  }
  if (hat.id === 'pirate_tricorn') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <path d="M10 42 Q32 22 54 42 Q32 50 10 42 Z" fill="${hat.swatchPrimary}" stroke="${hat.swatchSecondary}" stroke-width="2"/>
      <path d="M18 39 L24 22 Q32 18 40 22 L46 39 Z" fill="${hat.swatchPrimary}"/>
      <path d="M41 28 C48 16 55 15 54 24 C53 31 46 32 42 32 Z" fill="${hat.swatchAccent}"/>
      <circle cx="32" cy="31" r="3.5" fill="${hat.swatchSecondary}"/>
    </svg>`;
  }
  if (hat.id === 'cyber_headphones') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <path d="M16 38 A16 16 0 0 1 48 38" fill="none" stroke="${hat.swatchPrimary}" stroke-width="6" stroke-linecap="round"/>
      <polygon points="18,22 23,11 29,21" fill="${hat.swatchAccent}"/>
      <polygon points="46,22 41,11 35,21" fill="${hat.swatchAccent}"/>
      <rect x="10" y="33" width="10" height="16" rx="4" fill="${hat.swatchPrimary}" stroke="${hat.swatchSecondary}" stroke-width="2.2"/>
      <rect x="44" y="33" width="10" height="16" rx="4" fill="${hat.swatchPrimary}" stroke="${hat.swatchSecondary}" stroke-width="2.2"/>
    </svg>`;
  }
  if (hat.id === 'samurai_kabuto') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <path d="M10 46 L16 34 L48 34 L54 46 Z" fill="${hat.swatchAccent}"/>
      <path d="M16 38 C16 20 24 16 32 16 C40 16 48 20 48 38 Z" fill="${hat.swatchPrimary}"/>
      <path d="M18 14 Q32 32 46 14 Q32 24 18 14 Z" fill="${hat.swatchSecondary}"/>
      <circle cx="32" cy="27" r="3" fill="${hat.swatchSecondary}"/>
    </svg>`;
  }
  if (hat.id === 'celestial_halo') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <ellipse cx="32" cy="32" rx="22" ry="9" fill="none" stroke="${hat.swatchPrimary}" stroke-width="5"/>
      <ellipse cx="32" cy="32" rx="22" ry="9" fill="none" stroke="${hat.swatchAccent}" stroke-width="1.6" opacity="0.9"/>
      <polygon points="14,22 16,26 20,26 17,28 18,32 14,30 10,32 11,28 8,26 12,26" fill="${hat.swatchSecondary}"/>
      <polygon points="50,20 52,24 56,24 53,26 54,30 50,28 46,30 47,26 44,24 48,24" fill="${hat.swatchSecondary}"/>
    </svg>`;
  }
  if (hat.id === 'golden_crown') {
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <polygon points="12,44 16,20 26,32 32,14 38,32 48,20 52,44" fill="${hat.swatchPrimary}" stroke="#9a6408" stroke-width="2" stroke-linejoin="round"/>
      <rect x="12" y="40" width="40" height="7" rx="3" fill="#e5a71a"/>
      <circle cx="32" cy="40" r="3.5" fill="${hat.swatchSecondary}"/>
      <circle cx="21" cy="41" r="2.6" fill="${hat.swatchAccent}"/>
      <circle cx="43" cy="41" r="2.6" fill="${hat.swatchAccent}"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
    <polygon points="16,42 20,18 32,32" fill="${hat.swatchPrimary}"/>
    <polygon points="48,42 44,18 32,32" fill="${hat.swatchPrimary}"/>
    <circle cx="32" cy="40" r="14" fill="${hat.swatchSecondary}"/>
  </svg>`;
}

function buildUpgradePreviewSvg(up: MarketUpgradeDef): string {
  if (up.id === 'spring_paws') {
    return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <path d="M32 10 L46 28 L37 28 L37 42 L27 42 L27 28 L18 28 Z" fill="${up.accentColor}"/>
      <path d="M22 48 L42 48 M25 54 L39 54" stroke="#ffe38a" stroke-width="4" stroke-linecap="round"/>
    </svg>`;
  }
  if (up.id === 'bone_magnet') {
    return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <path d="M18 16 L18 36 A14 14 0 0 0 46 36 L46 16" fill="none" stroke="#ff5c5c" stroke-width="9" stroke-linecap="round"/>
      <rect x="13" y="12" width="10" height="8" rx="2" fill="#e8eef8"/>
      <rect x="41" y="12" width="10" height="8" rx="2" fill="#e8eef8"/>
      <circle cx="32" cy="24" r="5" fill="${up.accentColor}"/>
    </svg>`;
  }
  if (up.id === 'velvet_stealth') {
    return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <ellipse cx="32" cy="39" rx="14" ry="11" fill="${up.accentColor}"/>
      <circle cx="19" cy="26" r="5" fill="${up.accentColor}"/>
      <circle cx="28" cy="20" r="5" fill="${up.accentColor}"/>
      <circle cx="38" cy="20" r="5" fill="${up.accentColor}"/>
      <circle cx="46" cy="27" r="5" fill="${up.accentColor}"/>
    </svg>`;
  }
  if (up.id === 'air_grace') {
    return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <path d="M14 44 C18 24 34 14 52 16 C44 26 42 36 30 46 Z" fill="${up.accentColor}"/>
      <path d="M12 48 Q28 40 44 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    </svg>`;
  }
  if (up.id === 'golden_luck') {
    return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <polygon points="32,8 38,24 56,24 41,34 47,52 32,41 17,52 23,34 8,24 26,24" fill="${up.accentColor}"/>
      <circle cx="32" cy="31" r="6" fill="#fff7cc"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
    <polygon points="36,10 18,36 31,36 26,54 46,28 33,28" fill="${up.accentColor}"/>
  </svg>`;
}

function buildCatPreviewSvg(skin: CatSkinDef): string {
  const accessorySvg =
    skin.accessory === 'bowtie'
      ? `<polygon points="24,52 32,56 24,60" fill="${skin.swatchAccent}"/><polygon points="40,52 32,56 40,60" fill="${skin.swatchAccent}"/><circle cx="32" cy="56" r="2.8" fill="#ff7a92"/>`
      : skin.accessory === 'moon_charm'
        ? `<circle cx="32" cy="56" r="4.5" fill="none" stroke="${skin.swatchAccent}" stroke-width="2.2"/>`
        : skin.accessory === 'neon_visor'
          ? `<rect x="15" y="29" width="34" height="8" rx="4" fill="${skin.swatchAccent}" opacity="0.82"/>`
          : skin.accessory === 'lucky_bell'
            ? `<ellipse cx="32" cy="8" rx="11" ry="3" fill="none" stroke="#ffe46b" stroke-width="2.2"/><circle cx="32" cy="56" r="4.5" fill="#ffd740" stroke="#99640b" stroke-width="1.2"/>`
            : '';

  return `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
    <polygon points="14,26 17,11 28,20" fill="${skin.swatchPrimary}"/>
    <polygon points="50,26 47,11 36,20" fill="${skin.swatchPrimary}"/>
    <polygon points="17,24 19,15 25,20" fill="#f29e9e" opacity="0.75"/>
    <polygon points="47,24 45,15 39,20" fill="#f29e9e" opacity="0.75"/>
    <ellipse cx="32" cy="34" rx="18" ry="15" fill="${skin.swatchPrimary}"/>
    <ellipse cx="32" cy="42" rx="11" ry="7" fill="${skin.swatchSecondary}"/>
    <circle cx="24" cy="33" r="3.4" fill="${skin.swatchEye}"/>
    <circle cx="40" cy="33" r="3.4" fill="${skin.swatchEye}"/>
    <circle cx="24" cy="33" r="1.5" fill="#12141c"/>
    <circle cx="40" cy="33" r="1.5" fill="#12141c"/>
    <polygon points="30,38 34,38 32,41" fill="#f27a85"/>
    <rect x="20" y="48" width="24" height="5" rx="2.5" fill="${skin.swatchAccent}"/>
    ${accessorySvg}
  </svg>`;
}

function renderStarsMarkup(stars: number): string {
  let html = '';
  for (let i = 1; i <= 3; i++) {
    html += i <= stars ? '★' : '<span class="star-dim">★</span>';
  }
  return html;
}

async function boot(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const hudTop = document.getElementById('hud-top')!;
  const hudBottom = document.getElementById('hud-bottom')!;
  const hudLevelPill = document.getElementById('hud-level-pill')!;
  const hudLevel = document.getElementById('hud-level')!;
  const hudDistancePill = document.getElementById('hud-distance-pill')!;
  const hudDistance = document.getElementById('hud-distance')!;
  const hudDailyPill = document.getElementById('hud-daily-pill')!;
  const hudDailyLabel = document.getElementById('hud-daily-label')!;
  const hudDailyVal = document.getElementById('hud-daily-val')!;
  const hudBones = document.getElementById('hud-bones')!;
  const hudScorePill = document.getElementById('hud-score-pill')!;
  const hudScore = document.getElementById('hud-score')!;
  const hudTimerPill = document.getElementById('hud-timer-pill')!;
  const hudTimer = document.getElementById('hud-timer')!;
  const hudPawsPill = document.getElementById('hud-paws-pill')!;
  const hudPawsStatus = document.getElementById('hud-paws-status')!;
  const controlsHint = document.getElementById('controls-hint')!;
  const btnBuyPaws = document.getElementById('btn-buy-paws') as HTMLButtonElement;
  const btnHudMarket = document.getElementById('btn-hud-market') as HTMLButtonElement;
  const btnHudShop = document.getElementById('btn-hud-shop') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  const btnMenu = document.getElementById('btn-menu') as HTMLButtonElement;
  const toastBanner = document.getElementById('toast-banner')!;

  const touchControls = document.getElementById('touch-controls')!;
  const joystickZone = document.getElementById('touch-joystick-zone')!;
  const joystickKnob = document.getElementById('touch-joystick-knob')!;
  const btnTouchJump = document.getElementById('btn-touch-jump') as HTMLButtonElement;

  const overlayTitle = document.getElementById('overlay-title')!;
  const overlayCaught = document.getElementById('overlay-caught')!;
  const overlayLevelComplete = document.getElementById('overlay-level-complete')!;
  const overlayWin = document.getElementById('overlay-win')!;
  const overlayShop = document.getElementById('overlay-shop')!;
  const overlayMarket = document.getElementById('overlay-market')!;
  const overlayLeaderboard = document.getElementById('overlay-leaderboard')!;
  const overlayDaily = document.getElementById('overlay-daily')!;

  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
  const btnDailyChallenge = document.getElementById('btn-daily-challenge') as HTMLButtonElement;
  const btnDailyStart = document.getElementById('btn-daily-start') as HTMLButtonElement;
  const btnDailyClose = document.getElementById('btn-daily-close') as HTMLButtonElement;
  const btnTitleLeaderboard = document.getElementById('btn-title-leaderboard') as HTMLButtonElement;
  const btnTitleMarket = document.getElementById('btn-title-market') as HTMLButtonElement;
  const btnTitleShop = document.getElementById('btn-title-shop') as HTMLButtonElement;
  const btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  const btnCaughtLeaderboard = document.getElementById('btn-caught-leaderboard') as HTMLButtonElement;
  const btnCaughtMarket = document.getElementById('btn-caught-market') as HTMLButtonElement;
  const btnCaughtMenu = document.getElementById('btn-caught-menu') as HTMLButtonElement;
  const btnNextLevel = document.getElementById('btn-next-level') as HTMLButtonElement;
  const btnReplayLevel = document.getElementById('btn-replay-level') as HTMLButtonElement;
  const btnLcMarket = document.getElementById('btn-lc-market') as HTMLButtonElement;
  const btnLcShop = document.getElementById('btn-lc-shop') as HTMLButtonElement;
  const btnLcMenu = document.getElementById('btn-lc-menu') as HTMLButtonElement;
  const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  const btnWinMarket = document.getElementById('btn-win-market') as HTMLButtonElement;
  const btnWinShop = document.getElementById('btn-win-shop') as HTMLButtonElement;
  const btnWinMenu = document.getElementById('btn-win-menu') as HTMLButtonElement;
  const btnShopClose = document.getElementById('btn-shop-close') as HTMLButtonElement;
  const btnMarketClose = document.getElementById('btn-market-close') as HTMLButtonElement;
  const tabMarketHats = document.getElementById('tab-market-hats') as HTMLButtonElement;
  const tabMarketTrails = document.getElementById('tab-market-trails') as HTMLButtonElement;
  const tabMarketUpgrades = document.getElementById('tab-market-upgrades') as HTMLButtonElement;
  const btnLbClose = document.getElementById('btn-lb-close') as HTMLButtonElement;
  const btnLbPlayEndless = document.getElementById('btn-lb-play-endless') as HTMLButtonElement;
  const btnLbSortTime = document.getElementById('btn-lb-sort-time') as HTMLButtonElement;
  const btnLbSortBones = document.getElementById('btn-lb-sort-bones') as HTMLButtonElement;
  const btnLbSaveName = document.getElementById('btn-lb-save-name') as HTMLButtonElement;
  const btnSubmitScore = document.getElementById('btn-submit-score') as HTMLButtonElement;

  const titleStarBank = document.getElementById('title-star-bank')!;
  const titleBoneBank = document.getElementById('title-bone-bank') as HTMLButtonElement;
  const titleEndlessBest = document.getElementById('title-endless-best') as HTMLButtonElement;
  const titleControlsCopy = document.getElementById('title-controls-copy')!;
  const titleLevelContainer = document.getElementById('title-level-select')!;
  const winLevelContainer = document.getElementById('win-level-select')!;

  const dailyDateBadge = document.getElementById('daily-date-badge')!;
  const dailyModTitle = document.getElementById('daily-mod-title')!;
  const dailySeedChip = document.getElementById('daily-seed-chip')!;
  const dailyModDesc = document.getElementById('daily-mod-desc')!;
  const dailyGoalVal = document.getElementById('daily-goal-val')!;
  const dailyRewardVal = document.getElementById('daily-reward-val')!;
  const dailyStatusPill = document.getElementById('daily-status-pill')!;

  const caughtTitle = document.getElementById('caught-title')!;
  const caughtNewBest = document.getElementById('caught-new-best')!;
  const caughtDailyBanner = document.getElementById('caught-daily-banner')!;
  const caughtReason = document.getElementById('caught-reason')!;
  const caughtStatDist = document.getElementById('caught-stat-dist')!;
  const caughtDist = document.getElementById('caught-dist')!;
  const caughtBones = document.getElementById('caught-bones')!;
  const caughtStatTime = document.getElementById('caught-stat-time')!;
  const caughtTime = document.getElementById('caught-time')!;
  const caughtStatScore = document.getElementById('caught-stat-score')!;
  const caughtStatBest = document.getElementById('caught-stat-best')!;
  const caughtBest = document.getElementById('caught-best')!;

  const endlessSubmitBox = document.getElementById('endless-submit-box')!;
  const endlessSubmitLabel = document.getElementById('endless-submit-label')!;
  const endlessSubmitForm = document.getElementById('endless-submit-form')!;
  const endlessNicknameInput = document.getElementById('endless-nickname-input') as HTMLInputElement;
  const endlessSubmitDone = document.getElementById('endless-submit-done')!;
  const endlessSubmitDoneText = document.getElementById('endless-submit-done-text')!;

  const lbPersonalBest = document.getElementById('lb-personal-best')!;
  const lbNicknameInput = document.getElementById('lb-nickname-input') as HTMLInputElement;
  const lbTableWrap = document.getElementById('lb-table-wrap')!;
  const lbTableBody = document.getElementById('lb-table-body')!;

  const marketBoneBank = document.getElementById('market-bone-bank')!;
  const marketItemsGrid = document.getElementById('market-items-grid')!;

  const lcTitle = document.getElementById('lc-title')!;
  const lcSubtitle = document.getElementById('lc-subtitle')!;
  const lcStars = document.getElementById('lc-stars')!;
  const lcCritTime = document.getElementById('lc-crit-time')!;
  const lcCritBones = document.getElementById('lc-crit-bones')!;
  const lcTime = document.getElementById('lc-time')!;
  const lcBones = document.getElementById('lc-bones')!;
  const lcStarsEarned = document.getElementById('lc-stars-earned')!;
  const lcLockNotice = document.getElementById('lc-lock-notice')!;

  const winStars = document.getElementById('win-stars')!;
  const winCritTime = document.getElementById('win-crit-time')!;
  const winCritBones = document.getElementById('win-crit-bones')!;
  const winTime = document.getElementById('win-time')!;
  const winBones = document.getElementById('win-bones')!;
  const winStarBank = document.getElementById('win-star-bank')!;

  const shopStarBank = document.getElementById('shop-star-bank')!;
  const shopSkinsGrid = document.getElementById('shop-skins-grid')!;

  let shopOpen = false;
  let marketOpen = false;
  let marketTab: 'hats' | 'trails' | 'upgrades' = 'hats';
  let leaderboardOpen = false;
  let dailyOpen = false;
  let leaderboardSortBy: LeaderboardSortBy = 'time';
  let lastState: GameState | null = null;
  let prevScreen: GameState['screen'] | null = null;

  // Device-aware touch controls detection (auto-enables on coarse pointer, touch device, or first touch input)
  let touchControlsEnabled =
    window.matchMedia('(pointer: coarse)').matches ||
    ((navigator.maxTouchPoints ?? 0) > 0 && Math.min(window.innerWidth, window.innerHeight) <= 900);
  const updateTouchCopy = () => {
    if (touchControlsEnabled) {
      titleControlsCopy.textContent = 'Joystick to Move • Tap JUMP • Drag Screen to Look';
    }
  };
  updateTouchCopy();

  // Prevent iOS Safari accidental pinch-zoom gestures during multi-touch gameplay
  const preventGesture = (e: Event) => {
    e.preventDefault();
  };
  document.addEventListener('gesturestart', preventGesture, { passive: false });
  document.addEventListener('gesturechange', preventGesture, { passive: false });
  document.addEventListener('gestureend', preventGesture, { passive: false });

  const syncTouchControlsVisibility = () => {
    const show = Boolean(
      touchControlsEnabled &&
        lastState &&
        lastState.screen === 'playing' &&
        !shopOpen &&
        !marketOpen &&
        !leaderboardOpen &&
        !dailyOpen
    );
    touchControls.classList.toggle('active', show);
    if (!show) {
      resetJoystickVisual();
    }
  };

  window.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !touchControlsEnabled) {
        touchControlsEnabled = true;
        updateTouchCopy();
        syncTouchControlsVisibility();
      }
    },
    { passive: true }
  );

  let toastTimer = 0;
  const clearToast = () => {
    window.clearTimeout(toastTimer);
    toastBanner.classList.remove('show');
  };
  const showToast = (text: string, variant: 'gold' | 'alert' | 'mint' = 'gold') => {
    toastBanner.textContent = text;
    toastBanner.className = `show ${variant === 'alert' ? 'alert' : variant === 'mint' ? 'mint' : ''}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastBanner.classList.remove('show');
    }, 2800);
  };

  // Build all 31 level buttons in both Title and Victory containers
  const buildLevelGrid = (container: HTMLElement, startImmediately: boolean): HTMLButtonElement[] => {
    container.innerHTML = '';
    return LEVELS.map((lvl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-chip';
      btn.dataset.level = String(idx);
      btn.innerHTML = `
        <span class="lvl-num">LEVEL ${lvl.number}</span>
        <span class="lvl-name">${lvl.name}</span>
        <span class="lvl-stars"></span>
      `;
      btn.addEventListener('click', () => {
        game.selectLevel(idx, startImmediately);
      });
      container.appendChild(btn);
      return btn;
    });
  };

  let titleLevelButtons: HTMLButtonElement[] = [];
  let winLevelButtons: HTMLButtonElement[] = [];

  const updateStarDisplay = (container: HTMLElement, stars: number) => {
    const spans = Array.from(container.querySelectorAll('.big-star'));
    spans.forEach((el, i) => {
      el.classList.toggle('earned', i < stars);
    });
  };

  const renderShop = (st: GameState) => {
    shopStarBank.textContent = `★ ${st.starCurrency} Total Stars`;
    shopSkinsGrid.innerHTML = '';

    for (const skin of CAT_SKINS) {
      const owned = st.ownedSkins.includes(skin.id);
      const equipped = st.equippedSkin === skin.id;
      const canUnlock = st.starCurrency >= skin.cost;

      const card = document.createElement('div');
      card.className = `skin-card${equipped ? ' equipped' : ''}`;

      let btnLabel: string;
      if (equipped) {
        btnLabel = '✓ EQUIPPED';
      } else if (owned) {
        btnLabel = 'EQUIP';
      } else if (canUnlock) {
        btnLabel = `UNLOCK (${skin.cost}★)`;
      } else {
        btnLabel = `REQUIRES ${skin.cost}★`;
      }

      const btnClass = equipped
        ? 'skin-action-btn is-equipped'
        : owned
          ? 'skin-action-btn is-equip'
          : canUnlock
            ? 'skin-action-btn'
            : 'skin-action-btn cannot-afford';

      card.innerHTML = `
        <div class="skin-preview">${buildCatPreviewSvg(skin)}</div>
        <div class="skin-name">${skin.name}</div>
        <div class="skin-tagline">${skin.tagline}</div>
        <button type="button" class="${btnClass}" ${equipped ? 'disabled' : ''}>${btnLabel}</button>
      `;

      const actionBtn = card.querySelector('button')!;
      actionBtn.addEventListener('click', () => {
        if (owned) {
          game.equipSkin(skin.id);
        } else {
          game.buySkin(skin.id);
        }
      });

      shopSkinsGrid.appendChild(card);
    }
  };

  const renderLeaderboard = (st: GameState, scrollToRecent = false) => {
    lbPersonalBest.textContent = `Your Best: ${formatTime(st.endlessBestTimeSec)} • ${st.endlessBestBones} Bones`;

    btnLbSortTime.classList.toggle('active', leaderboardSortBy === 'time');
    btnLbSortTime.setAttribute('aria-selected', String(leaderboardSortBy === 'time'));
    btnLbSortBones.classList.toggle('active', leaderboardSortBy === 'bones');
    btnLbSortBones.setAttribute('aria-selected', String(leaderboardSortBy === 'bones'));

    if (document.activeElement !== lbNicknameInput) {
      lbNicknameInput.value = st.playerNickname;
    }

    const ranked = buildRankedLeaderboard(st.endlessLeaderboard, leaderboardSortBy);
    lbTableBody.innerHTML = '';

    let recentRowEl: HTMLTableRowElement | null = null;
    for (const entry of ranked) {
      const tr = document.createElement('tr');
      const isRecent = Boolean(st.endlessLastSubmittedId && entry.id === st.endlessLastSubmittedId);
      if (entry.isPlayer) {
        tr.classList.add('lb-row-player');
      }
      if (isRecent) {
        tr.classList.add('lb-row-recent');
        recentRowEl = tr;
      }

      const tdRank = document.createElement('td');
      const rankBadge = document.createElement('span');
      rankBadge.className = `lb-rank-badge${entry.rank <= 3 ? ` rank-${entry.rank}` : ''}`;
      rankBadge.textContent = `#${entry.rank}`;
      tdRank.appendChild(rankBadge);

      const tdName = document.createElement('td');
      const nameWrap = document.createElement('div');
      nameWrap.className = 'lb-name-cell';
      const nameText = document.createElement('span');
      nameText.className = 'lb-name-text';
      nameText.textContent = entry.nickname;
      nameWrap.appendChild(nameText);

      if (entry.isPlayer) {
        const youPill = document.createElement('span');
        youPill.className = 'lb-pill you';
        youPill.textContent = 'YOU';
        nameWrap.appendChild(youPill);
      }
      if (isRecent) {
        const newPill = document.createElement('span');
        newPill.className = 'lb-pill new-entry';
        newPill.textContent = 'NEW';
        nameWrap.appendChild(newPill);
      }
      tdName.appendChild(nameWrap);

      const tdTime = document.createElement('td');
      tdTime.className = 'col-num';
      const timeSpan = document.createElement('span');
      timeSpan.className = 'lb-stat-strong lb-stat-time';
      timeSpan.textContent = formatTime(entry.survivalTimeSec);
      tdTime.appendChild(timeSpan);

      const tdBones = document.createElement('td');
      tdBones.className = 'col-num';
      const bonesSpan = document.createElement('span');
      bonesSpan.className = 'lb-stat-strong lb-stat-bones';
      bonesSpan.textContent = `${entry.fishBones}`;
      tdBones.appendChild(bonesSpan);

      tr.appendChild(tdRank);
      tr.appendChild(tdName);
      tr.appendChild(tdTime);
      tr.appendChild(tdBones);
      lbTableBody.appendChild(tr);
    }

    if (scrollToRecent && recentRowEl) {
      requestAnimationFrame(() => {
        recentRowEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    } else if (scrollToRecent) {
      lbTableWrap.scrollTop = 0;
    }
  };

  const renderMarket = (st: GameState) => {
    marketBoneBank.textContent = `🦴 ${st.fishBoneCurrency} Fish Bones`;
    tabMarketHats.classList.toggle('active', marketTab === 'hats');
    tabMarketHats.setAttribute('aria-selected', String(marketTab === 'hats'));
    tabMarketTrails.classList.toggle('active', marketTab === 'trails');
    tabMarketTrails.setAttribute('aria-selected', String(marketTab === 'trails'));
    tabMarketUpgrades.classList.toggle('active', marketTab === 'upgrades');
    tabMarketUpgrades.setAttribute('aria-selected', String(marketTab === 'upgrades'));

    marketItemsGrid.innerHTML = '';

    if (marketTab === 'hats') {
      for (const hat of CAT_HATS) {
        const owned = st.ownedHats.includes(hat.id);
        const equipped = st.equippedHat === hat.id;
        const canAfford = st.fishBoneCurrency >= hat.cost;

        const card = document.createElement('div');
        card.className = `skin-card${equipped ? ' equipped' : ''}`;

        const btnLabel = equipped
          ? '✓ EQUIPPED'
          : owned
            ? 'EQUIP'
            : `BUY (${hat.cost} 🦴)`;
        const btnClass = equipped
          ? 'skin-action-btn is-equipped'
          : owned
            ? 'skin-action-btn is-equip'
            : canAfford
              ? 'skin-action-btn'
              : 'skin-action-btn cannot-afford';

        card.innerHTML = `
          <div class="skin-preview">${buildHatPreviewSvg(hat)}</div>
          <div class="skin-name">${hat.name}</div>
          <div class="skin-tagline">${hat.tagline}</div>
          <button type="button" class="${btnClass}" ${equipped ? 'disabled' : ''}>${btnLabel}</button>
        `;
        card.querySelector('button')!.addEventListener('click', () => {
          if (owned) {
            game.equipHat(hat.id);
          } else {
            game.buyHat(hat.id);
          }
        });
        marketItemsGrid.appendChild(card);
      }
      return;
    }

    if (marketTab === 'trails') {
      for (const trail of CAT_TRAILS) {
        const owned = st.ownedTrails.includes(trail.id);
        const equipped = st.equippedTrail === trail.id;
        const canAfford = st.fishBoneCurrency >= trail.cost;

        const card = document.createElement('div');
        card.className = `skin-card${equipped ? ' equipped' : ''}`;

        const primaryColor = trail.colors[0] ?? '#ffe36e';
        const pawSvg =
          trail.id === 'none'
            ? ''
            : `<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true" style="filter:drop-shadow(0 0 5px ${primaryColor}); flex-shrink:0;">
                <ellipse cx="32" cy="41" rx="13" ry="10" fill="${primaryColor}"/>
                <circle cx="18" cy="27" r="5" fill="${primaryColor}"/>
                <circle cx="27" cy="19" r="5.2" fill="${primaryColor}"/>
                <circle cx="38" cy="19" r="5.2" fill="${primaryColor}"/>
                <circle cx="46" cy="27" r="5" fill="${primaryColor}"/>
              </svg>`;
        const dotsHtml = trail.colors
          .map((c) => `<span class="trail-dot" style="background:${c}; color:${c};"></span>`)
          .join('');
        const btnLabel = equipped
          ? '✓ EQUIPPED'
          : owned
            ? 'EQUIP'
            : `BUY (${trail.cost} 🦴)`;
        const btnClass = equipped
          ? 'skin-action-btn is-equipped'
          : owned
            ? 'skin-action-btn is-equip'
            : canAfford
              ? 'skin-action-btn'
              : 'skin-action-btn cannot-afford';

        card.innerHTML = `
          <div class="trail-preview">${pawSvg}${dotsHtml}</div>
          <div class="skin-name">${trail.name}</div>
          <div class="skin-tagline">${trail.tagline}</div>
          <button type="button" class="${btnClass}" ${equipped ? 'disabled' : ''}>${btnLabel}</button>
        `;
        card.querySelector('button')!.addEventListener('click', () => {
          if (owned) {
            game.equipTrail(trail.id);
          } else {
            game.buyTrail(trail.id);
          }
        });
        marketItemsGrid.appendChild(card);
      }
      return;
    }

    for (const up of MARKET_UPGRADES) {
      const level = st.upgrades[up.id] ?? 0;
      const isMax = level >= 3;
      const nextCost = isMax ? 0 : up.costs[level];
      const canAfford = !isMax && st.fishBoneCurrency >= nextCost;

      const card = document.createElement('div');
      card.className = `skin-card${isMax ? ' equipped' : ''}`;

      const pipsHtml = [1, 2, 3]
        .map((n) => `<span class="upgrade-pip${level >= n ? ' filled' : ''}"></span>`)
        .join('');
      const effectText = isMax
        ? `MAX: ${up.levelDescriptions[2]}`
        : `Next (Lv ${level + 1}): ${up.levelDescriptions[level]}`;
      const btnLabel = isMax ? '✓ MAX LEVEL' : `UPGRADE LV ${level + 1} (${nextCost} 🦴)`;
      const btnClass = isMax
        ? 'skin-action-btn is-equipped'
        : canAfford
          ? 'skin-action-btn'
          : 'skin-action-btn cannot-afford';

      card.innerHTML = `
        <div class="skin-preview">${buildUpgradePreviewSvg(up)}</div>
        <div class="skin-name">${up.name}</div>
        <div class="upgrade-pips" aria-label="Level ${level} of 3">${pipsHtml}</div>
        <div class="skin-tagline">${up.tagline}</div>
        <div class="upgrade-effect-chip">${effectText}</div>
        <button type="button" class="${btnClass}" ${isMax ? 'disabled' : ''}>${btnLabel}</button>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        game.buyUpgrade(up.id);
      });
      marketItemsGrid.appendChild(card);
    }
  };

  const renderDailyModal = (st: GameState) => {
    const dc = st.dailyChallenge;
    dailyDateBadge.textContent = dc.dateKey;
    dailyModTitle.textContent = dc.title.toUpperCase();
    dailyModTitle.style.color = dc.accentColor;
    dailySeedChip.textContent = `SEED #${(dc.seed % 100000).toString().padStart(5, '0')}`;
    dailyModDesc.textContent = dc.description;
    dailyGoalVal.textContent = dc.goalLabel;
    dailyRewardVal.textContent = `+${dc.bonusBones} 🦴 Fish Bones`;

    if (dc.claimedToday) {
      dailyStatusPill.className = 'daily-status-pill claimed';
      dailyStatusPill.textContent = '✓ Today\'s Bonus Claimed! Replay anytime for fun & practice.';
      btnDailyStart.textContent = 'REPLAY DAILY RUN';
    } else {
      dailyStatusPill.className = 'daily-status-pill';
      dailyStatusPill.textContent = '✦ Reach Today\'s Goal to Claim Bonus Fish Bones!';
      btnDailyStart.textContent = 'START DAILY RUN';
    }
  };

  const closeAllModals = () => {
    shopOpen = false;
    marketOpen = false;
    leaderboardOpen = false;
    dailyOpen = false;
    overlayShop.classList.remove('active');
    overlayMarket.classList.remove('active');
    overlayLeaderboard.classList.remove('active');
    overlayDaily.classList.remove('active');
  };

  const setShopOpen = (open: boolean) => {
    if (open) {
      marketOpen = false;
      leaderboardOpen = false;
      dailyOpen = false;
      overlayMarket.classList.remove('active');
      overlayLeaderboard.classList.remove('active');
      overlayDaily.classList.remove('active');
    }
    shopOpen = open;
    overlayShop.classList.toggle('active', open);
    if (lastState && lastState.screen === 'playing') {
      game.setPaused(open || marketOpen || leaderboardOpen || dailyOpen);
    }
    if (open && lastState) {
      renderShop(lastState);
    }
    syncTouchControlsVisibility();
  };

  const setMarketOpen = (open: boolean) => {
    if (open) {
      shopOpen = false;
      leaderboardOpen = false;
      dailyOpen = false;
      overlayShop.classList.remove('active');
      overlayLeaderboard.classList.remove('active');
      overlayDaily.classList.remove('active');
    }
    marketOpen = open;
    overlayMarket.classList.toggle('active', open);
    if (lastState && lastState.screen === 'playing') {
      game.setPaused(open || shopOpen || leaderboardOpen || dailyOpen);
    }
    if (open && lastState) {
      renderMarket(lastState);
    }
    syncTouchControlsVisibility();
  };

  const setLeaderboardOpen = (open: boolean, scrollToRecent = false) => {
    if (open) {
      shopOpen = false;
      marketOpen = false;
      dailyOpen = false;
      overlayShop.classList.remove('active');
      overlayMarket.classList.remove('active');
      overlayDaily.classList.remove('active');
    }
    leaderboardOpen = open;
    overlayLeaderboard.classList.toggle('active', open);
    if (lastState && lastState.screen === 'playing') {
      game.setPaused(open || shopOpen || marketOpen || dailyOpen);
    }
    if (open && lastState) {
      renderLeaderboard(lastState, scrollToRecent);
    }
    syncTouchControlsVisibility();
  };

  const setDailyOpen = (open: boolean) => {
    if (open) {
      shopOpen = false;
      marketOpen = false;
      leaderboardOpen = false;
      overlayShop.classList.remove('active');
      overlayMarket.classList.remove('active');
      overlayLeaderboard.classList.remove('active');
    }
    dailyOpen = open;
    overlayDaily.classList.toggle('active', open);
    if (lastState && lastState.screen === 'playing') {
      game.setPaused(open || shopOpen || marketOpen || leaderboardOpen);
    }
    if (open && lastState) {
      renderDailyModal(lastState);
    }
    syncTouchControlsVisibility();
  };

  const syncLevelButtons = (buttons: HTMLButtonElement[], st: GameState) => {
    buttons.forEach((btn, idx) => {
      const unlocked = st.unlockedLevels[idx] ?? idx === 0;
      const bestStars = st.bestStarsByLevel[idx] ?? 0;
      btn.classList.toggle('selected', idx === st.levelIndex && unlocked);
      btn.classList.toggle('locked', !unlocked);
      const starsEl = btn.querySelector('.lvl-stars')!;
      if (unlocked) {
        starsEl.className = 'lvl-stars';
        starsEl.innerHTML = renderStarsMarkup(bestStars);
      } else {
        starsEl.className = 'lvl-stars lvl-lock';
        starsEl.textContent = '🔒 Get 3★ prev';
      }
    });
  };

  const applyStarResultToOverlay = (
    res: StarResult | null,
    starsEl: HTMLElement,
    critTimeEl: HTMLElement,
    critBonesEl: HTMLElement,
    timeValEl: HTMLElement,
    bonesValEl: HTMLElement
  ) => {
    if (!res) return;
    updateStarDisplay(starsEl, res.stars);
    timeValEl.textContent = `${formatTime(res.elapsedTime)} / ${formatTime(res.timeLimit)} ${res.metTime ? '✓' : '✗'}`;
    bonesValEl.textContent = `${res.bonesCollected} / ${res.totalBones} ${res.metBones ? '✓' : '✗'}`;
    critTimeEl.className = `criteria-chip ${res.metTime ? 'pass' : 'fail'}`;
    critBonesEl.className = `criteria-chip ${res.metBones ? 'pass' : 'fail'}`;
  };

  const syncUI = (st: GameState) => {
    if (st.screen === 'playing' && prevScreen !== 'playing') {
      closeAllModals();
    }
    prevScreen = st.screen;
    lastState = st;
    const isEndless = st.mode === 'endless';
    const dc = st.dailyChallenge;
    const isDaily = isEndless && dc.active;

    btnDailyChallenge.classList.toggle('claimed', dc.claimedToday);
    btnDailyChallenge.textContent = dc.claimedToday
      ? `✓ DAILY: ${dc.title.toUpperCase()}`
      : `✦ DAILY: ${dc.title.toUpperCase()}`;

    if (isEndless) {
      hudLevelPill.className = isDaily ? 'hud-pill daily-pill' : 'hud-pill endless-pill';
      hudLevel.textContent = isDaily ? `Daily: ${dc.title}` : 'Endless Alley';
      hudDistancePill.style.display = 'inline-flex';
      hudDistance.textContent = `${st.endlessDistance}m`;
      if (isDaily) {
        hudDailyPill.style.display = 'inline-flex';
        hudDailyPill.classList.toggle('goal-met', dc.goalMetThisRun);
        hudDailyLabel.textContent = dc.goalMetThisRun ? 'DAILY ✓' : 'GOAL';
        hudDailyVal.textContent = dc.goalMetThisRun
          ? dc.bonusAwardedThisRun
            ? `+${dc.bonusBones} 🦴!`
            : 'COMPLETE'
          : dc.progressLabel;
      } else {
        hudDailyPill.style.display = 'none';
      }
      hudBones.textContent = `${st.bonesCollected}`;
      hudScorePill.style.display = 'none';
      hudTimerPill.style.display = 'inline-flex';
      hudTimer.textContent = formatTime(st.elapsedTime);
      hudTimerPill.classList.remove('timer-over');
      controlsHint.textContent = isDaily
        ? `Daily Modifier: ${dc.tagline} • Look for glowing rooftop & basement shortcuts!`
        : 'WASD / Arrows: Move • Space: Jump • Drag or Q/E: Camera • Look for rooftop & basement shortcuts!';
    } else {
      hudLevelPill.className = 'hud-pill level-pill';
      hudLevel.textContent = `Level ${st.levelNumber}: ${st.levelName}`;
      hudDistancePill.style.display = 'none';
      hudDailyPill.style.display = 'none';
      hudBones.textContent = `${st.bonesCollected} / ${st.totalBones}`;
      hudScorePill.style.display = 'none';
      hudTimerPill.style.display = 'inline-flex';
      const overTime = st.elapsedTime > THREE_STAR_TIME_LIMIT;
      hudTimer.textContent = `${formatTime(st.elapsedTime)} / ${formatTime(THREE_STAR_TIME_LIMIT)}`;
      hudTimerPill.classList.toggle('timer-over', overTime);
      controlsHint.textContent =
        'WASD / Arrows: Move • Space: Jump • Drag or Q/E: Camera • All bones in 1:30 = 3★!';
    }

    btnHudMarket.textContent = `🦴 ${st.fishBoneCurrency} Market`;
    btnHudShop.textContent = `★ ${st.starCurrency} Shop`;
    titleStarBank.textContent = `★ ${st.starCurrency}`;
    titleBoneBank.textContent = `🦴 ${st.fishBoneCurrency}`;
    titleEndlessBest.textContent =
      st.endlessBestTimeSec > 0 || st.endlessBestBones > 0
        ? `∞ Best: ${formatTime(st.endlessBestTimeSec)} • ${st.endlessBestBones} Bones`
        : '∞ Endless Ranks';

    if (st.paddedPaws) {
      hudPawsPill.classList.remove('paws-locked');
      hudPawsPill.classList.add('paws-active');
      hudPawsStatus.textContent = 'Silent';
      btnBuyPaws.classList.remove('ready');
    } else {
      hudPawsPill.classList.add('paws-locked');
      hudPawsPill.classList.remove('paws-active');
      hudPawsStatus.textContent = 'Loud';
      btnBuyPaws.textContent = `Unlock Paws (${st.paddedPawsCost})`;
      if (st.screen === 'playing' && st.bonesCollected >= st.paddedPawsCost) {
        btnBuyPaws.classList.add('ready');
      } else {
        btnBuyPaws.classList.remove('ready');
      }
    }

    const playing = st.screen === 'playing';
    hudTop.classList.toggle('visible', playing);
    hudBottom.classList.toggle('visible', playing);
    syncTouchControlsVisibility();

    overlayTitle.classList.toggle('active', st.screen === 'title');
    overlayCaught.classList.toggle('active', st.screen === 'gameover');
    overlayLevelComplete.classList.toggle('active', st.screen === 'level_complete');
    overlayWin.classList.toggle('active', st.screen === 'victory');

    syncLevelButtons(titleLevelButtons, st);
    syncLevelButtons(winLevelButtons, st);

    if (isEndless) {
      caughtTitle.textContent = isDaily ? 'DAILY RUN OVER!' : 'ENDLESS RUN OVER!';
      caughtNewBest.classList.toggle('show', st.endlessNewBest);
      if (isDaily) {
        caughtDailyBanner.classList.add('show');
        caughtDailyBanner.classList.toggle('success', dc.goalMetThisRun);
        if (dc.bonusAwardedThisRun) {
          caughtDailyBanner.textContent = `✓ Daily Goal Complete (${dc.title})! +${dc.bonusBones} 🦴 Bonus Fish Bones Added!`;
        } else if (dc.goalMetThisRun) {
          caughtDailyBanner.textContent = `✓ Daily Goal Reached (${dc.title})! (Daily bonus already claimed today)`;
        } else {
          caughtDailyBanner.textContent = `Daily Goal (${dc.title}): ${dc.progressLabel} — Retry today's exact layout!`;
        }
      } else {
        caughtDailyBanner.classList.remove('show', 'success');
      }
      caughtStatTime.style.display = 'block';
      caughtTime.textContent = formatTime(st.elapsedTime);
      caughtBones.textContent = `${st.bonesCollected}`;
      caughtStatDist.style.display = 'block';
      caughtDist.textContent = `${st.endlessDistance}m`;
      caughtStatScore.style.display = 'none';
      caughtStatBest.style.display = 'block';
      caughtBest.textContent = formatTime(st.endlessBestTimeSec);

      endlessSubmitBox.classList.add('show');
      btnCaughtLeaderboard.style.display = 'inline-flex';

      if (st.endlessRunSubmitted) {
        endlessSubmitLabel.textContent = 'Run Posted to Endless Leaderboard';
        endlessSubmitForm.style.display = 'none';
        endlessSubmitDone.classList.add('show');
        const ranked = buildRankedLeaderboard(st.endlessLeaderboard, 'time');
        const entry = ranked.find((r) => r.id === st.endlessLastSubmittedId);
        if (entry) {
          endlessSubmitDoneText.innerHTML = `✓ Posted as <strong>${entry.nickname}</strong> — Rank <strong>#${entry.rank}</strong> (Time)`;
        } else {
          endlessSubmitDoneText.textContent = '✓ Posted to Leaderboard!';
        }
      } else {
        endlessSubmitLabel.textContent = 'Enter Arcade Tag to Post Your Run';
        endlessSubmitForm.style.display = 'flex';
        endlessSubmitDone.classList.remove('show');
        if (document.activeElement !== endlessNicknameInput && !endlessNicknameInput.value) {
          endlessNicknameInput.value = st.playerNickname;
        }
      }

      btnRetry.textContent = isDaily ? 'RETRY DAILY' : 'RETRY';
      btnCaughtMenu.textContent = 'MAIN MENU';
    } else {
      caughtTitle.textContent = 'BARKED AT!';
      caughtNewBest.classList.remove('show');
      caughtDailyBanner.classList.remove('show', 'success');
      caughtStatDist.style.display = 'none';
      caughtBones.textContent = `${st.bonesCollected} / ${st.totalBones}`;
      caughtStatTime.style.display = 'block';
      caughtTime.textContent = formatTime(st.elapsedTime);
      caughtStatScore.style.display = 'none';
      caughtStatBest.style.display = 'none';
      endlessSubmitBox.classList.remove('show');
      btnCaughtLeaderboard.style.display = 'none';
      btnRetry.textContent = 'TRY AGAIN';
      btnCaughtMenu.textContent = 'MAIN MENU';
    }

    const res = st.lastStarResult;
    if (st.screen === 'level_complete' && res) {
      applyStarResultToOverlay(res, lcStars, lcCritTime, lcCritBones, lcTime, lcBones);
      lcStarsEarned.textContent = `+${res.starsAdded} ★ (Total: ${st.starCurrency}★)`;
      const nextLvl = LEVELS[st.levelIndex + 1];
      const nextUnlocked = st.unlockedLevels[st.levelIndex + 1] ?? false;
      if (nextLvl) {
        btnNextLevel.disabled = !nextUnlocked;
        btnNextLevel.textContent = nextUnlocked
          ? `NEXT: ${nextLvl.name.toUpperCase()}`
          : '🔒 GET 3★ TO UNLOCK';
      }
      lcLockNotice.style.display = nextUnlocked ? 'none' : 'block';
    }

    if (st.screen === 'victory' && res) {
      applyStarResultToOverlay(res, winStars, winCritTime, winCritBones, winTime, winBones);
      winStarBank.textContent = `★ ${st.starCurrency}`;
    }

    if (shopOpen) {
      renderShop(st);
    }
    if (marketOpen) {
      renderMarket(st);
    }
    if (leaderboardOpen) {
      renderLeaderboard(st);
    }
    if (dailyOpen) {
      renderDailyModal(st);
    }
  };

  // Virtual Analog Joystick handling (multi-touch safe, independent pointerId)
  let joystickPointerId: number | null = null;
  let joystickCenterX = 0;
  let joystickCenterY = 0;
  const JOYSTICK_MAX_RADIUS = 36;

  function resetJoystickVisual(): void {
    joystickPointerId = null;
    joystickZone.classList.remove('dragging');
    joystickKnob.style.transform = 'translate(0px, 0px)';
  }

  // Gate Start, Endless & Daily CTAs until 3D models & textures finish loading
  btnStart.disabled = true;
  btnStart.textContent = 'LOADING...';
  btnEndless.disabled = true;
  btnDailyChallenge.disabled = true;
  btnDailyStart.disabled = true;

  const game = new AlleyPawsGame(canvas, {
    onStateChange: syncUI,
    onToast: showToast,
    onCaught: (reason) => {
      caughtReason.textContent = reason;
    },
    onLevelComplete: (level, result) => {
      lcTitle.textContent = `LEVEL ${level.number} CLEAR!`;
      lcSubtitle.textContent =
        result.stars === 3
          ? `${level.completeSubtitle} Next level unlocked!`
          : `Earned ${result.stars}★! Collect all bones within 1:30 for 3★ to unlock the next level.`;
      showToast(
        result.stars === 3
          ? `★★★ Perfect! +3★ & Next Level Unlocked!`
          : `Earned ${result.stars}★ (+${result.stars}★ total)`,
        result.stars === 3 ? 'mint' : 'gold'
      );
    },
    onVictory: (result) => {
      showToast(`Grand Victory! Earned ${result.stars}★ (+${result.stars}★)!`, 'mint');
    },
    onMuteChange: (muted) => {
      btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    },
  });

  // Bind Virtual Joystick pointer events
  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - joystickCenterX;
    const dy = clientY - joystickCenterY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, JOYSTICK_MAX_RADIUS);
    const nx = dist > 0.001 ? (dx / dist) * (clamped / JOYSTICK_MAX_RADIUS) : 0;
    const ny = dist > 0.001 ? (dy / dist) * (clamped / JOYSTICK_MAX_RADIUS) : 0;

    joystickKnob.style.transform = `translate(${nx * JOYSTICK_MAX_RADIUS}px, ${ny * JOYSTICK_MAX_RADIUS}px)`;

    // Apply small deadzone so gentle rest doesn't drift the cat
    const mag = Math.hypot(nx, ny);
    if (mag < 0.12) {
      game.setTouchMove(0, 0);
    } else {
      game.setTouchMove(nx, ny);
    }
  };

  joystickZone.addEventListener('pointerdown', (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (joystickPointerId !== null) return;
    joystickPointerId = e.pointerId;
    joystickZone.setPointerCapture(e.pointerId);
    joystickZone.classList.add('dragging');
    const rect = joystickZone.getBoundingClientRect();
    joystickCenterX = rect.left + rect.width * 0.5;
    joystickCenterY = rect.top + rect.height * 0.5;
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  joystickZone.addEventListener('pointermove', (e: PointerEvent) => {
    if (e.pointerId !== joystickPointerId) return;
    e.stopPropagation();
    e.preventDefault();
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  const endJoystick = (e: PointerEvent) => {
    if (e.pointerId !== joystickPointerId) return;
    e.stopPropagation();
    resetJoystickVisual();
    game.setTouchMove(0, 0);
  };
  joystickZone.addEventListener('pointerup', endJoystick);
  joystickZone.addEventListener('pointercancel', endJoystick);

  // Bind Mobile Jump button (multi-touch safe)
  btnTouchJump.addEventListener('pointerdown', (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    btnTouchJump.classList.add('pressed');
    game.triggerTouchJump();
  });

  const releaseJumpBtn = (e: PointerEvent) => {
    e.stopPropagation();
    btnTouchJump.classList.remove('pressed');
  };
  btnTouchJump.addEventListener('pointerup', releaseJumpBtn);
  btnTouchJump.addEventListener('pointercancel', releaseJumpBtn);
  btnTouchJump.addEventListener('pointerleave', releaseJumpBtn);

  titleLevelButtons = buildLevelGrid(titleLevelContainer, false);
  winLevelButtons = buildLevelGrid(winLevelContainer, true);

  btnLbPlayEndless.disabled = true;

  await game.init();

  btnStart.disabled = false;
  btnStart.textContent = 'PLAY';
  btnEndless.disabled = false;
  btnDailyChallenge.disabled = false;
  btnDailyStart.disabled = false;
  btnLbPlayEndless.disabled = false;
  btnMute.textContent = game.isMuted() ? 'Sound: Off' : 'Sound: On';

  btnStart.addEventListener('click', () => {
    closeAllModals();
    game.startGame();
  });
  btnEndless.addEventListener('click', () => {
    closeAllModals();
    game.startEndlessMode();
  });
  btnDailyChallenge.addEventListener('click', () => setDailyOpen(true));
  btnDailyClose.addEventListener('click', () => setDailyOpen(false));
  btnDailyStart.addEventListener('click', () => {
    closeAllModals();
    game.startDailyChallenge();
  });
  btnRetry.addEventListener('click', () => {
    closeAllModals();
    game.retryGame();
  });
  const goToMainMenu = () => {
    closeAllModals();
    clearToast();
    game.returnToMenu();
  };
  btnCaughtMenu.addEventListener('click', goToMainMenu);
  btnLcMenu.addEventListener('click', goToMainMenu);
  btnWinMenu.addEventListener('click', goToMainMenu);
  btnNextLevel.addEventListener('click', () => game.nextLevel());
  btnReplayLevel.addEventListener('click', () => game.retryGame());
  btnPlayAgain.addEventListener('click', () => game.playAgainFromStart());
  btnMenu.addEventListener('click', goToMainMenu);
  btnBuyPaws.addEventListener('click', () => game.tryUnlockPaddedPawsWithBones());
  btnMute.addEventListener('click', () => {
    const muted = game.toggleMute();
    btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });

  btnTitleShop.addEventListener('click', () => setShopOpen(true));
  btnHudShop.addEventListener('click', () => setShopOpen(true));
  btnLcShop.addEventListener('click', () => setShopOpen(true));
  btnWinShop.addEventListener('click', () => setShopOpen(true));
  btnShopClose.addEventListener('click', () => setShopOpen(false));

  // Fish Market Shop triggers & tabs
  btnTitleMarket.addEventListener('click', () => setMarketOpen(true));
  titleBoneBank.addEventListener('click', () => setMarketOpen(true));
  btnHudMarket.addEventListener('click', () => setMarketOpen(true));
  btnCaughtMarket.addEventListener('click', () => setMarketOpen(true));
  btnLcMarket.addEventListener('click', () => setMarketOpen(true));
  btnWinMarket.addEventListener('click', () => setMarketOpen(true));
  btnMarketClose.addEventListener('click', () => setMarketOpen(false));

  tabMarketHats.addEventListener('click', () => {
    marketTab = 'hats';
    if (lastState) renderMarket(lastState);
  });
  tabMarketTrails.addEventListener('click', () => {
    marketTab = 'trails';
    if (lastState) renderMarket(lastState);
  });
  tabMarketUpgrades.addEventListener('click', () => {
    marketTab = 'upgrades';
    if (lastState) renderMarket(lastState);
  });

  // Leaderboard triggers & controls
  btnTitleLeaderboard.addEventListener('click', () => setLeaderboardOpen(true));
  titleEndlessBest.addEventListener('click', () => setLeaderboardOpen(true));
  btnCaughtLeaderboard.addEventListener('click', () => setLeaderboardOpen(true, true));
  btnLbClose.addEventListener('click', () => setLeaderboardOpen(false));
  btnLbPlayEndless.addEventListener('click', () => {
    closeAllModals();
    game.startEndlessMode();
  });

  btnLbSortTime.addEventListener('click', () => {
    leaderboardSortBy = 'time';
    if (lastState) renderLeaderboard(lastState);
  });
  btnLbSortBones.addEventListener('click', () => {
    leaderboardSortBy = 'bones';
    if (lastState) renderLeaderboard(lastState);
  });

  const handleSaveTag = () => {
    const saved = game.setPlayerNickname(lbNicknameInput.value);
    lbNicknameInput.value = saved;
    endlessNicknameInput.value = saved;
  };
  btnLbSaveName.addEventListener('click', handleSaveTag);
  lbNicknameInput.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveTag();
      lbNicknameInput.blur();
    }
  });

  const handleSubmitEndlessRun = () => {
    const entry = game.submitEndlessScore(endlessNicknameInput.value);
    if (entry) {
      endlessNicknameInput.value = entry.nickname;
      lbNicknameInput.value = entry.nickname;
    }
  };
  btnSubmitScore.addEventListener('click', handleSubmitEndlessRun);
  endlessNicknameInput.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmitEndlessRun();
      endlessNicknameInput.blur();
    }
  });
}

void boot();
