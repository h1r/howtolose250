import type { ReelSymbolId } from '../types/game';

const BASE = import.meta.env.BASE_URL;

export const ASSET_URLS = {
  bill250: `${BASE}assets/bill_250.png`,
  polaroidCoowners: `${BASE}assets/polaroid_coowners.png`,
  fieldBg: `${BASE}assets/field_bg.png`,
  casinoCarpetBg: `${BASE}assets/casino_carpet_bg.png`,
  qbHands: `${BASE}assets/qb_hands.png`,
  linemanRush: `${BASE}assets/lineman_rush.png`,
  linemanPunch: `${BASE}assets/lineman_punch.png`,
  linemanTeammate: `${BASE}assets/lineman_teammate.png`,
  edCctvRant: `${BASE}assets/ed_cctv_rant.png`,
  edCctvChart: `${BASE}assets/ed_cctv_chart.png`,
  edCctvFurious: `${BASE}assets/ed_cctv_furious.png`,
  edCctvTackle: `${BASE}assets/ed_cctv_tackle.png`,
  reelIcons: {
    football: `${BASE}assets/reel_icons/football.png`,
    helmet: `${BASE}assets/reel_icons/helmet.png`,
    dollar: `${BASE}assets/reel_icons/dollar.png`,
    cherry: `${BASE}assets/reel_icons/cherry.png`,
    cracked_visor: `${BASE}assets/reel_icons/cracked_visor.png`,
    wide_open: `${BASE}assets/reel_icons/wide_open.png`,
    td_bonus: `${BASE}assets/reel_icons/td_bonus.png`,
  } satisfies Record<ReelSymbolId, string>,
};

export interface LoadedCanvasAssets {
  fieldBg: HTMLImageElement;
  qbHands: HTMLImageElement;
  linemanRush: HTMLImageElement;
  linemanPunch: HTMLImageElement;
  linemanTeammate: HTMLImageElement;
  edCctvRant: HTMLImageElement;
  edCctvChart: HTMLImageElement;
  edCctvFurious: HTMLImageElement;
  edCctvTackle: HTMLImageElement;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load asset: ${src}`));
    img.src = src;
  });
}

export async function preloadAllAssets(): Promise<LoadedCanvasAssets> {
  const [
    fieldBg,
    qbHands,
    linemanRush,
    linemanPunch,
    linemanTeammate,
    edCctvRant,
    edCctvChart,
    edCctvFurious,
    edCctvTackle,
  ] = await Promise.all([
    loadImage(ASSET_URLS.fieldBg),
    loadImage(ASSET_URLS.qbHands),
    loadImage(ASSET_URLS.linemanRush),
    loadImage(ASSET_URLS.linemanPunch),
    loadImage(ASSET_URLS.linemanTeammate),
    loadImage(ASSET_URLS.edCctvRant),
    loadImage(ASSET_URLS.edCctvChart),
    loadImage(ASSET_URLS.edCctvFurious),
    loadImage(ASSET_URLS.edCctvTackle),
  ]);

  // Warm browser cache for DOM-rendered assets as well
  const domSrcs = [
    ASSET_URLS.bill250,
    ASSET_URLS.polaroidCoowners,
    ASSET_URLS.casinoCarpetBg,
    ...Object.values(ASSET_URLS.reelIcons),
  ];
  await Promise.allSettled(domSrcs.map((src) => loadImage(src)));

  return {
    fieldBg,
    qbHands,
    linemanRush,
    linemanPunch,
    linemanTeammate,
    edCctvRant,
    edCctvChart,
    edCctvFurious,
    edCctvTackle,
  };
}
