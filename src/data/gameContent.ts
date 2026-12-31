import type { AudibleConfig, AudibleId, BonusOutcome, ReelSymbolId } from '../types/game';

export const REEL_STRIP: ReelSymbolId[] = [
  'football',
  'helmet',
  'dollar',
  'cherry',
  'cracked_visor',
  'wide_open',
  'td_bonus',
];

export const AUDIBLES: AudibleConfig[] = [
  {
    id: 'STANDARD',
    shortLabel: 'STD',
    label: 'STANDARD',
    tacticTag: 'Deep bomb',
    subtitle: 'Classic pocket trust',
    receiptLabel: 'STANDARD X',
    crtPunchline: 'POCKET COLLAPSED! CHOKE!',
    hotkey: '1',
  },
  {
    id: 'MAX_PROTECT',
    shortLabel: 'MAX',
    label: 'MAX PROTECT',
    tacticTag: '#74 blocks',
    subtitle: 'Extra blocker (#74)',
    receiptLabel: 'MAX PROTECT X',
    crtPunchline: 'TEAMMATE #74 CLOCKED YOU!',
    hotkey: '2',
  },
  {
    id: 'PUMP_FAKE',
    shortLabel: 'PUMP',
    label: 'PUMP FAKE',
    tacticTag: 'Freeze #99',
    subtitle: 'Freeze the rush',
    receiptLabel: 'PUMP FAKE X',
    crtPunchline: 'RESPECTFUL UPPERCUT!',
    hotkey: '3',
  },
  {
    id: 'QUICK_SLANT',
    shortLabel: 'SLANT',
    label: 'QUICK SLANT',
    tacticTag: 'Fast zip',
    subtitle: 'Release in 0.4s',
    receiptLabel: 'QUICK SLANT X',
    crtPunchline: 'STUFFED WITH OWN BALL!',
    hotkey: '4',
  },
  {
    id: 'ROLL_OUT',
    shortLabel: 'ROLL',
    label: 'ROLL OUT',
    tacticTag: 'Scramble',
    subtitle: 'Escape right edge',
    receiptLabel: 'ROLL OUT X',
    crtPunchline: 'WAITING AT THE PYLON!',
    hotkey: '5',
  },
];

export const AUDIBLE_MAP: Record<AudibleId, AudibleConfig> = Object.fromEntries(
  AUDIBLES.map((item) => [item.id, item])
) as Record<AudibleId, AudibleConfig>;

export const RIGGED_OUTCOMES: BonusOutcome[] = [
  {
    reels: ['wide_open', 'wide_open', 'wide_open'],
    banner: 'WIDE OPEN RECEIVER!',
    oddsLabel: '44% WIN PROBABILITY',
    oddsReceipt: '44% WIN',
  },
  {
    reels: ['td_bonus', 'td_bonus', 'td_bonus'],
    banner: 'TD BONUS UNLOCKED!',
    oddsLabel: '68% WIN PROBABILITY',
    oddsReceipt: '68% WIN',
  },
  {
    reels: ['dollar', 'football', 'helmet'],
    banner: '44% WIN PROBABILITY!',
    oddsLabel: '44% WIN PROBABILITY',
    oddsReceipt: '44% WIN',
  },
  {
    reels: ['helmet', 'wide_open', 'helmet'],
    banner: 'WIDE OPEN RECEIVER!',
    oddsLabel: '51% WIN PROBABILITY',
    oddsReceipt: '51% WIN',
  },
];

export const ED_RANTS = {
  idle: [
    'ED: BITCOIN IS FAKE! SHOW ME THE HQ!',
    'ED: NOBODY IN THIS BAR EVEN OWNS A FULL NODE!',
    'ED: MY 2018 CHART SAYS YOU STILL CHOKE!',
    'ED: FEED ANOTHER $250, GENIUS. I DARE YA.',
  ],
  spinning: [
    'ED: RIGGED REELS! JUST LIKE SATOSHI!',
    'ED: 44% WIN ODDS? MY COUSIN IS A BOOKIE!',
    'ED: WATCH #13. HE IS OPEN FOR NOTHING!',
  ],
  choke: [
    'ED: 93%?! MY GRANDMA RELEASES FASTER!',
    'ED: LOOK AT THE LINE! STRAIGHT DOWN TO ZERO!',
    'ED: THAT IS PURE 2018 CRASH ENERGY!',
    'ED: PUT $250 MORE IN! YOU ARE DUE, PAL!',
  ],
  early: [
    'ED: 86.0% ACCURACY?! PATHETIC DUCK!',
    'ED: SCARED OF #99 SO YOU THREW A FLOATER!',
    'ED: EVEN A PAPER WALLET THROWS TIGHTER!',
  ],
  highLoss: [
    'ED: DOWN $1,000+ AND STILL CALLING SLANTS!',
    'ED: HASAN AND BRIAN ARE LAUGHING AT YOU!',
    'ED: CHECK THE 7TH PLACE POT! PURE PENNIES!',
  ],
  MAX_PROTECT: [
    'ED: HA! YOUR OWN #74 SENT YOU TO THE MOON!',
    'ED: MAX PROTECT? MORE LIKE MAX CONCUSSION!',
  ],
  PUMP_FAKE: [
    'ED: HE NODDED AT YOU THEN ENDED YOUR NIGHT!',
    'ED: NICE FAKE, GENIUS. WRONG SPORT!',
  ],
  QUICK_SLANT: [
    'ED: HE CAUGHT IT AND PUNCHED YOU WITH IT!',
    'ED: 120 MILLISECONDS OF FALSE HOPE!',
  ],
  ROLL_OUT: [
    'ED: HE ALREADY HAD A CHAIR SET UP RIGHT!',
    'ED: RUNNING RIGHT INTO A BRICK WALL!',
  ],
  btcPost: [
    'ED: I TOLD YOU! NO HQ! NO REFUND!',
    'ED: TRY PAYING IN REAL DOLLARS NEXT TIME!',
  ],
};

export const MUTE_ED_ESCALATIONS: Array<{
  caption: string;
  cutsceneLine: string;
  volumeLabel: string;
}> = [
  {
    caption: 'ED: DID YOU JUST TRY TO MUTE ME?!',
    cutsceneLine: 'DID YOU JUST TRY TO MUTE ME?! THAT BUTTON IS A DECOY!',
    volumeLabel: 'VOL +200%',
  },
  {
    caption: 'ED: TRY PAYING IN BITCOIN, I DARE YOU!',
    cutsceneLine: 'OH SO YOU WANT QUIET? TRY PAYING IN BITCOIN, I DARE YOU! SHOW ME THE HQ!',
    volumeLabel: 'VOL +400%',
  },
  {
    caption: 'ED: I BOUGHT THE AMP! HIT 0.002 BTC!',
    cutsceneLine: 'I BOUGHT THE BAR AMP! GO AHEAD, HIT THAT 0.002 BTC SWITCH IF YOU DARE!',
    volumeLabel: 'VOL: MAX ED',
  },
  {
    caption: 'ED: YOU CANNOT MUTE A 2018 TRENDLINE!',
    cutsceneLine: 'YOU CANNOT MUTE A 2018 TRENDLINE! REAL AUDIO IS THE TOP-RIGHT SCREW!',
    volumeLabel: 'UNMUTABLE',
  },
];

export const RECEIPT_STATUS_LINES = [
  'STATISTICALLY DUE!',
  'ALMOST CERTAINLY NEXT!',
  'ONE SPIN FROM GLORY!',
  'CO-OWNERS APPROVE!',
  'COMMISSIONER NOTIFIED',
  'HOUSE EDGE: 100.0%',
  'TRY A DIFFERENT AUDIBLE',
];

export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  if (amount < 0) return `-$${formatted}`;
  if (showSign && amount > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function formatCents(cents: number): string {
  const dollars = (cents / 100).toFixed(2);
  return `$${dollars}`;
}
