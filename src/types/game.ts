export type GamePhase =
  | 'IDLE_INSERT_BILL'
  | 'FEEDING_BILL'
  | 'SPINNING_REELS'
  | 'BONUS_TRIGGER'
  | 'ED_CUTSCENE'
  | 'SELECT_AUDIBLE'
  | 'PRE_SNAP_READY'
  | 'CHARGING_THROW'
  | 'UNDERTHROWN'
  | 'IMPACT_HITSTOP'
  | 'KNOCKOUT_RESULT'
  | 'BTC_BREACH';

export type AudibleId =
  | 'STANDARD'
  | 'MAX_PROTECT'
  | 'PUMP_FAKE'
  | 'QUICK_SLANT'
  | 'ROLL_OUT';

export type ReelSymbolId =
  | 'football'
  | 'helmet'
  | 'dollar'
  | 'cherry'
  | 'cracked_visor'
  | 'wide_open'
  | 'td_bonus';

export type EdMood = 'rant' | 'chart' | 'furious' | 'breached';

export type InspectTarget = 'receipt' | 'polaroid' | 'bill' | 'ed_cctv' | 'rules' | null;

export interface EdCutscene {
  image: 'rant' | 'chart' | 'furious';
  header: string;
  line: string;
  badge?: string;
  durationMs: number;
  nextPhase: GamePhase;
}

export interface AudibleConfig {
  id: AudibleId;
  shortLabel: string;
  label: string;
  tacticTag: string;
  subtitle: string;
  receiptLabel: string;
  crtPunchline: string;
  hotkey: string;
}

export interface BonusOutcome {
  reels: [ReelSymbolId, ReelSymbolId, ReelSymbolId];
  banner: string;
  oddsLabel: string;
  oddsReceipt: string;
}

export interface ReceiptData {
  spinNumber: number;
  isBtcEasterEgg: boolean;
  buyInLine: string;
  throwChargeLine: string;
  releaseGapLine: string;
  audibleLine: string;
  oddsLine: string;
  accuracyLine: string;
  payoutLine: string;
  potLine: string;
  statusLine: string;
}

export interface ImpactCrack {
  id: number;
  xPct: number;
  yPct: number;
  isGreenTint: boolean;
}
