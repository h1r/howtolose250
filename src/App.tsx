import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ArcadeButtons } from './components/ArcadeButtons';
import { BillAcceptor } from './components/BillAcceptor';
import { CRTViewport, type PlayOutcomeEvent } from './components/CRTViewport';
import { EdCCTV } from './components/EdCCTV';
import { InspectModal } from './components/InspectModal';
import { MarqueeHeader } from './components/MarqueeHeader';
import { ReelWindow } from './components/ReelWindow';
import { ThermalReceipt } from './components/ThermalReceipt';
import {
  AUDIBLE_MAP,
  AUDIBLES,
  ED_RANTS,
  formatCents,
  MUTE_ED_ESCALATIONS,
  RECEIPT_STATUS_LINES,
  RIGGED_OUTCOMES,
} from './data/gameContent';
import './styles/cabinet.css';
import type {
  AudibleId,
  BonusOutcome,
  EdCutscene,
  EdMood,
  GamePhase,
  ImpactCrack,
  InspectTarget,
  ReceiptData,
} from './types/game';
import { ASSET_URLS, type LoadedCanvasAssets, preloadAllAssets } from './utils/assetLoader';

const INITIAL_SEVENTH_PLACE_CENTS = 7504; // $75.04

function pickRandom<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function App() {
  const [assets, setAssets] = useState<LoadedCanvasAssets | null>(null);
  const [phase, setPhase] = useState<GamePhase>('IDLE_INSERT_BILL');
  const [spinNumber, setSpinNumber] = useState(0);
  const [totalLosses, setTotalLosses] = useState(0);
  const [seventhPlaceCents, setSeventhPlaceCents] = useState(INITIAL_SEVENTH_PLACE_CENTS);
  const [pennyFlash, setPennyFlash] = useState(false);

  const [currentOutcome, setCurrentOutcome] = useState<BonusOutcome>(RIGGED_OUTCOMES[0]);
  const [audible, setAudible] = useState<AudibleId>('STANDARD');
  const [triedAudibles, setTriedAudibles] = useState<AudibleId[]>([]);
  const [chokeTargetPct, setChokeTargetPct] = useState(93);
  const [holdingThrow, setHoldingThrow] = useState(false);
  const [muteEdPressed, setMuteEdPressed] = useState(false);

  // Visual juice state (CSS class flags only — never dynamic React keys on canvas/reel ancestors!)
  const [crack, setCrack] = useState<ImpactCrack | null>(null);
  const [isDegaussing, setIsDegaussing] = useState(false);
  const [isRecoiling, setIsRecoiling] = useState(false);

  // Ed CCTV + Full-CRT Cutscenes + Discovery state
  const [edMood, setEdMood] = useState<EdMood>('rant');
  const [edCaption, setEdCaption] = useState(ED_RANTS.idle[0]);
  const [edFuryLevel, setEdFuryLevel] = useState(0);
  const [edEncounters, setEdEncounters] = useState(0);
  const [isEdRattling, setIsEdRattling] = useState(false);
  const [activeCutscene, setActiveCutscene] = useState<EdCutscene | null>(null);
  const [btcDiscovered, setBtcDiscovered] = useState(false);

  // Thermal Receipt state
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [receiptTorn, setReceiptTorn] = useState(false);

  // Tap-to-Enlarge Close-Up Inspector Modal
  const [inspectTarget, setInspectTarget] = useState<InspectTarget>(null);

  // Real audio mute toggle (disguised top-right brass screw)
  const [audioMuted, setAudioMuted] = useState(false);

  const timersRef = useRef<number[]>([]);
  const seventhPlaceRef = useRef(INITIAL_SEVENTH_PLACE_CENTS);
  seventhPlaceRef.current = seventhPlaceCents;

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Preload assets & unlock Web Audio on first gesture
  useEffect(() => {
    let active = true;
    preloadAllAssets()
      .then((loaded) => {
        if (active) setAssets(loaded);
      })
      .catch((err) => console.error('Asset preload error:', err));

    const unlockOnce = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce);

    return () => {
      active = false;
      clearScheduled();
      soundEngine.stopThrowTension();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, [clearScheduled]);

  // Real-time 7TH PLACE accrued interest (+$0.01 every 15s)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSeventhPlaceCents((prev) => prev + 1);
      setPennyFlash(true);
      soundEngine.playPennyTick();
      window.setTimeout(() => setPennyFlash(false), 450);
    }, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const triggerEdCutscene = useCallback(
    (cs: EdCutscene) => {
      clearScheduled();
      setActiveCutscene(cs);
      setEdMood(cs.image);
      setEdCaption(`ED: ${cs.line}`);
      setEdEncounters((c) => c + 1);
      setIsEdRattling(false);
      window.requestAnimationFrame(() => {
        setIsEdRattling(true);
        schedule(() => setIsEdRattling(false), 440);
      });
      setPhase('ED_CUTSCENE');
      schedule(() => {
        setActiveCutscene(null);
        setPhase(cs.nextPhase);
      }, cs.durationMs);
    },
    [clearScheduled, schedule]
  );

  const handleSkipCutscene = useCallback(() => {
    if (phase !== 'ED_CUTSCENE' || !activeCutscene) return;
    soundEngine.playButtonPress(false);
    clearScheduled();
    const targetNext = activeCutscene.nextPhase;
    setActiveCutscene(null);
    setPhase(targetNext);
  }, [phase, activeCutscene, clearScheduled]);

  const handleToggleAudioMute = useCallback(() => {
    soundEngine.unlock();
    setAudioMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleTearReceipt = useCallback(() => {
    if (!receipt || receiptTorn) return;
    soundEngine.playReceiptTear();
    setReceiptTorn(true);
    schedule(() => {
      setReceiptVisible(false);
      setReceipt(null);
      setReceiptTorn(false);
    }, 320);
  }, [receipt, receiptTorn, schedule]);

  // Step 1: Insert $250 Bill
  const handleInsertBill = useCallback(() => {
    if (phase !== 'IDLE_INSERT_BILL' && phase !== 'KNOCKOUT_RESULT') return;
    soundEngine.unlock();
    clearScheduled();
    setInspectTarget(null);

    if (receipt) {
      setReceiptVisible(false);
      setReceiptTorn(false);
    }

    if (crack) {
      soundEngine.playDegauss();
      setCrack(null);
      setIsDegaussing(false);
      window.requestAnimationFrame(() => {
        setIsDegaussing(true);
        schedule(() => setIsDegaussing(false), 360);
      });
    }

    const nextSpin = spinNumber + 1;
    const outcome = RIGGED_OUTCOMES[(nextSpin - 1) % RIGGED_OUTCOMES.length];
    setSpinNumber(nextSpin);
    setCurrentOutcome(outcome);
    setTotalLosses((prev) => prev - 250);
    setHoldingThrow(false);
    setChokeTargetPct(nextSpin === 1 ? 93 : 91 + Math.floor(Math.random() * 4));
    if (nextSpin === 1) {
      setAudible('STANDARD');
    }

    setEdMood('chart');
    setEdCaption(pickRandom(ED_RANTS.spinning));

    soundEngine.playBillInsert();
    setPhase('FEEDING_BILL');

    schedule(() => {
      setPhase('SPINNING_REELS');
    }, 540);
  }, [phase, crack, receipt, spinNumber, clearScheduled, schedule]);

  // Step 2: Reels Stop -> Rigged Bonus Flash -> Optional Ed Cutscene -> Playbook or Pre-Snap
  const handleSpinComplete = useCallback(() => {
    soundEngine.playRiggedBonusFanfare();
    setPhase('BONUS_TRIGGER');
    setEdMood('rant');
    setEdCaption(
      spinNumber >= 2
        ? 'ED: PICK ANY AUDIBLE! STILL 0%!'
        : 'ED: OH SURE, WIDE OPEN! WAIT FOR #99!'
    );

    schedule(() => {
      if (spinNumber === 2) {
        triggerEdCutscene({
          image: 'chart',
          header: 'CAM-04 HIJACK • ED',
          badge: '2018 CHART ALERT',
          line: 'ANOTHER $250?! LOOK AT MY 2018 CHART! STRAIGHT TO ZERO, JUST LIKE BITCOIN!',
          durationMs: 3600,
          nextPhase: 'SELECT_AUDIBLE',
        });
      } else if (spinNumber === 4) {
        triggerEdCutscene({
          image: 'rant',
          header: 'CAM-04 INTERVENTION',
          badge: 'DOWN $1,000!',
          line: 'A GRAND FOR A $75 POT?! WHATEVER YOU DO, DO NOT TOUCH THAT 0.002 BTC SWITCH!',
          durationMs: 3600,
          nextPhase: 'SELECT_AUDIBLE',
        });
      } else {
        setPhase(spinNumber >= 2 ? 'SELECT_AUDIBLE' : 'PRE_SNAP_READY');
      }
    }, 850);
  }, [spinNumber, schedule, triggerEdCutscene]);

  // Step 3: Hold To Throw press / release
  const handleThrowDown = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButtonPress(true);
    setHoldingThrow(true);
    if (phase === 'PRE_SNAP_READY' || phase === 'SELECT_AUDIBLE') {
      setTriedAudibles((prev) => (prev.includes(audible) ? prev : [...prev, audible]));
      setPhase('CHARGING_THROW');
      setEdMood('chart');
      setEdCaption('ED: AIM FOR 95%! HA, AS IF!');
    }
  }, [phase, audible]);

  const handleThrowUp = useCallback(() => {
    setHoldingThrow(false);
  }, []);

  const handleImpactStart = useCallback(
    (xPct: number, yPct: number, isGreen: boolean) => {
      setCrack({ id: Date.now(), xPct, yPct, isGreenTint: isGreen });
      setIsRecoiling(false);
      window.requestAnimationFrame(() => {
        setIsRecoiling(true);
        schedule(() => setIsRecoiling(false), 310);
      });
    },
    [schedule]
  );

  // Step 5: Knockout complete -> $0.00 fanfare + receipt stub
  const handlePlayResult = useCallback(
    (evt: PlayOutcomeEvent) => {
      soundEngine.playZeroPayoutFanfare();
      setPhase('KNOCKOUT_RESULT');
      setHoldingThrow(false);
      setTriedAudibles((prev) => (prev.includes(evt.audible) ? prev : [...prev, evt.audible]));

      let nextCaption = pickRandom(ED_RANTS.choke);
      if (evt.kind === 'early') {
        nextCaption = pickRandom(ED_RANTS.early);
      } else if (evt.audible !== 'STANDARD') {
        nextCaption = pickRandom(ED_RANTS[evt.audible]);
      } else if (totalLosses <= -1000) {
        nextCaption = pickRandom(ED_RANTS.highLoss);
      }
      setEdMood('chart');
      setEdCaption(nextCaption);

      const statusLine =
        spinNumber === 1
          ? RECEIPT_STATUS_LINES[0]
          : pickRandom(RECEIPT_STATUS_LINES.slice(1));

      const nextReceipt: ReceiptData = {
        spinNumber,
        isBtcEasterEgg: false,
        buyInLine: '$250.00',
        throwChargeLine:
          evt.kind === 'early' ? `${evt.chargePct}% EARLY` : `${evt.chargePct}% CHOKED`,
        releaseGapLine:
          evt.kind === 'early'
            ? `${evt.releaseGapSec.toFixed(2)}s EARLY`
            : `${evt.releaseGapSec.toFixed(2)}s LATE`,
        audibleLine: AUDIBLE_MAP[evt.audible].receiptLabel,
        oddsLine: currentOutcome.oddsReceipt,
        accuracyLine: '86.0%',
        payoutLine: '$0.00',
        potLine: formatCents(seventhPlaceRef.current),
        statusLine,
      };

      setReceipt(nextReceipt);
      setReceiptTorn(false);
      setReceiptVisible(false);
      schedule(() => {
        soundEngine.playReceiptPrint();
        setReceiptVisible(true);
      }, 90);
    },
    [currentOutcome.oddsReceipt, schedule, spinNumber, totalLosses]
  );

  // Fake MUTE ED Trap -> Hijacks main CRT with full-screen furious Ed cutscene!
  const handleMuteEd = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButtonPress(false);
    setMuteEdPressed(true);
    schedule(() => setMuteEdPressed(false), 120);

    const nextFury = edFuryLevel + 1;
    setEdFuryLevel(nextFury);
    const esc = MUTE_ED_ESCALATIONS[(nextFury - 1) % MUTE_ED_ESCALATIONS.length];
    soundEngine.playMuteEdBackfire(nextFury);

    // Hijack CRT smoothly whenever we're not in the middle of spinning, charging, or BTC breach
    const returnPhase: GamePhase =
      phase === 'ED_CUTSCENE' && activeCutscene
        ? activeCutscene.nextPhase
        : phase === 'IDLE_INSERT_BILL' ||
            phase === 'SELECT_AUDIBLE' ||
            phase === 'PRE_SNAP_READY' ||
            phase === 'KNOCKOUT_RESULT'
          ? phase
          : 'IDLE_INSERT_BILL';

    if (
      phase !== 'FEEDING_BILL' &&
      phase !== 'SPINNING_REELS' &&
      phase !== 'CHARGING_THROW' &&
      phase !== 'BTC_BREACH'
    ) {
      triggerEdCutscene({
        image: 'furious',
        header: 'CAM-04 HIJACK • ED',
        badge: `MUTE FAIL: ${esc.volumeLabel}`,
        line: esc.cutsceneLine,
        durationMs: 3100,
        nextPhase: returnPhase,
      });
    } else {
      setEdMood('furious');
      setEdCaption(esc.caption);
      setIsEdRattling(false);
      window.requestAnimationFrame(() => {
        setIsEdRattling(true);
        schedule(() => setIsEdRattling(false), 440);
      });
    }
  }, [edFuryLevel, phase, activeCutscene, schedule, triggerEdCutscene]);

  // PAY 0.002 BTC Easter Egg
  const handlePressBtc = useCallback(() => {
    if (phase === 'BTC_BREACH' || phase === 'FEEDING_BILL' || phase === 'SPINNING_REELS') {
      return;
    }
    soundEngine.unlock();
    soundEngine.playButtonPress(true);
    soundEngine.stopThrowTension();
    soundEngine.playBtcAlarm();
    clearScheduled();

    setInspectTarget(null);
    setActiveCutscene(null);
    setBtcDiscovered(true);
    setEdEncounters((c) => c + 1);
    setHoldingThrow(false);
    setCrack(null);
    setReceiptVisible(false);
    setReceiptTorn(false);
    setEdMood('breached');
    setEdCaption('ED: WHERE IS THE HEADQUARTERS?!');
    setIsEdRattling(false);
    window.requestAnimationFrame(() => {
      setIsEdRattling(true);
      schedule(() => setIsEdRattling(false), 440);
    });
    setPhase('BTC_BREACH');
  }, [phase, clearScheduled, schedule]);

  const handleBtcImpactComplete = useCallback(() => {
    soundEngine.playZeroPayoutFanfare();
    setPhase('KNOCKOUT_RESULT');
    setEdMood('furious');
    setEdCaption(pickRandom(ED_RANTS.btcPost));

    const btcReceipt: ReceiptData = {
      spinNumber,
      isBtcEasterEgg: true,
      buyInLine: '0.002 BTC',
      throwChargeLine: 'TACKLED!',
      releaseGapLine: 'NO HQ FOUND',
      audibleLine: 'SATOSHI X',
      oddsLine: '0.0% WIN',
      accuracyLine: '86.0%',
      payoutLine: '$0.00',
      potLine: formatCents(seventhPlaceRef.current),
      statusLine: 'FIAT ONLY, GENIUS!',
    };
    setReceipt(btcReceipt);
    setReceiptTorn(false);
    setReceiptVisible(false);
    schedule(() => {
      soundEngine.playReceiptPrint();
      setReceiptVisible(true);
    }, 90);
  }, [schedule, spinNumber]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || inspectTarget) return;
      const key = e.key.toLowerCase();
      if (key === ' ' && (phase === 'PRE_SNAP_READY' || phase === 'SELECT_AUDIBLE')) {
        e.preventDefault();
        handleThrowDown();
      } else if (key === ' ' && phase === 'ED_CUTSCENE') {
        e.preventDefault();
        handleSkipCutscene();
      } else if (key === 'b' && (phase === 'IDLE_INSERT_BILL' || phase === 'KNOCKOUT_RESULT')) {
        e.preventDefault();
        handleInsertBill();
      } else if (key === 'm') {
        e.preventDefault();
        handleMuteEd();
      } else if (phase === 'SELECT_AUDIBLE' && ['1', '2', '3', '4', '5'].includes(key)) {
        const picked = AUDIBLES[Number(key) - 1];
        if (picked) {
          soundEngine.playButtonPress(false);
          setAudible(picked.id);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') handleThrowUp();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, inspectTarget, handleThrowDown, handleThrowUp, handleSkipCutscene, handleInsertBill, handleMuteEd]);

  const billReady = phase === 'IDLE_INSERT_BILL' || phase === 'KNOCKOUT_RESULT';
  const throwReady =
    phase === 'PRE_SNAP_READY' || phase === 'SELECT_AUDIBLE' || phase === 'CHARGING_THROW';
  const throwSpotlight = phase === 'PRE_SNAP_READY';

  return (
    <main className="stage">
      <div
        className="casino-backdrop"
        style={{ backgroundImage: `url(${ASSET_URLS.casinoCarpetBg})` }}
        aria-hidden="true"
      />
      <div className="casino-backdrop-vignette" aria-hidden="true" />

      <div className={`cabinet ${isRecoiling ? 'cabinet--recoil' : ''}`}>
        <div className="wood-rail wood-rail--left" aria-hidden="true" />

        <div className="cabinet-core">
          <MarqueeHeader
            totalLosses={totalLosses}
            seventhPlaceCents={seventhPlaceCents}
            pennyFlash={pennyFlash}
            celebrate={phase === 'BONUS_TRIGGER' || phase === 'KNOCKOUT_RESULT'}
            audioMuted={audioMuted}
            onToggleAudioMute={handleToggleAudioMute}
            onOpenRules={() => {
              soundEngine.playButtonPress(false);
              setInspectTarget('rules');
            }}
          />

          <ReelWindow
            spinId={spinNumber}
            outcome={currentOutcome}
            spinning={phase === 'SPINNING_REELS'}
            showBonusFlash={phase === 'BONUS_TRIGGER'}
            onSpinComplete={handleSpinComplete}
          />

          <CRTViewport
            assets={assets}
            phase={phase}
            spinNumber={spinNumber}
            outcome={currentOutcome}
            audible={audible}
            triedAudibles={triedAudibles}
            activeCutscene={activeCutscene}
            showAudibleStrip={phase === 'SELECT_AUDIBLE'}
            holdingThrow={holdingThrow}
            chokeTargetPct={chokeTargetPct}
            crack={crack}
            isDegaussing={isDegaussing}
            onSelectAudible={(id) => {
              soundEngine.playButtonPress(false);
              setAudible(id);
            }}
            onConfirmSnap={() => {
              soundEngine.playButtonPress(false);
              setPhase('PRE_SNAP_READY');
            }}
            onSkipCutscene={handleSkipCutscene}
            onCanvasInsertBill={handleInsertBill}
            onCanvasThrowDown={handleThrowDown}
            onCanvasThrowUp={handleThrowUp}
            onImpactStart={handleImpactStart}
            onPlayResult={handlePlayResult}
            onBtcImpactComplete={handleBtcImpactComplete}
            onOpenReceiptModal={() => {
              soundEngine.playButtonPress(false);
              if (receipt) setInspectTarget('receipt');
            }}
            onInspectPolaroid={() => {
              soundEngine.playButtonPress(false);
              setInspectTarget('polaroid');
            }}
          />

          <section className="control-deck" aria-label="Slot machine lower control deck">
            <div className="deck-row-top">
              <EdCCTV
                mood={edMood}
                rattling={isEdRattling}
                onInspect={() => {
                  soundEngine.playButtonPress(false);
                  setInspectTarget('ed_cctv');
                }}
              />

              <BillAcceptor
                billReady={billReady}
                feeding={phase === 'FEEDING_BILL'}
                spotlight={phase === 'IDLE_INSERT_BILL'}
                onInsertBill={handleInsertBill}
                onInspectBill={() => {
                  soundEngine.playButtonPress(false);
                  setInspectTarget('bill');
                }}
              />

              <ThermalReceipt
                receipt={receipt}
                visible={receiptVisible}
                torn={receiptTorn}
                onOpenModal={() => {
                  soundEngine.playButtonPress(false);
                  if (receipt) setInspectTarget('receipt');
                }}
              />
            </div>

            <ArcadeButtons
              throwReady={throwReady}
              throwSpotlight={throwSpotlight}
              throwPressed={holdingThrow}
              onThrowDown={handleThrowDown}
              onThrowUp={handleThrowUp}
              onMuteEd={handleMuteEd}
              mutePressed={muteEdPressed}
              btcDisabled={
                phase === 'BTC_BREACH' || phase === 'FEEDING_BILL' || phase === 'SPINNING_REELS'
              }
              onPressBtc={handlePressBtc}
            />
          </section>
        </div>

        <div className="wood-rail wood-rail--right" aria-hidden="true" />
      </div>

      <InspectModal
        target={inspectTarget}
        receipt={receipt}
        edMood={edMood}
        edCaption={edCaption}
        edFuryLevel={edFuryLevel}
        edEncounters={edEncounters}
        audiblesTriedCount={triedAudibles.length}
        btcDiscovered={btcDiscovered}
        billReady={billReady}
        onClose={() => setInspectTarget(null)}
        onTearReceipt={handleTearReceipt}
        onInsertBill={handleInsertBill}
        onMuteEd={handleMuteEd}
      />
    </main>
  );
}

export default App;
