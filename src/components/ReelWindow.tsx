import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { REEL_STRIP } from '../data/gameContent';
import type { BonusOutcome, ReelSymbolId } from '../types/game';
import { ASSET_URLS } from '../utils/assetLoader';
import { Screw } from './Screw';

interface ReelWindowProps {
  spinId: number;
  outcome: BonusOutcome;
  spinning: boolean;
  showBonusFlash: boolean;
  onSpinComplete: () => void;
}

const SYM_COUNT = REEL_STRIP.length;
const REEL_STOP_MS = [750, 1100, 1450];
// Duplicate strip 4 times so scrolling wraps seamlessly with plenty of visible buffer
const LOOP_STRIP: ReelSymbolId[] = [...REEL_STRIP, ...REEL_STRIP, ...REEL_STRIP, ...REEL_STRIP];

export const ReelWindow: React.FC<ReelWindowProps> = ({
  spinId,
  outcome,
  spinning,
  showBonusFlash,
  onSpinComplete,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stripRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const [cellHeight, setCellHeight] = useState(52);
  const currentPosRef = useRef<number[]>([0, 2, 1]); // logical symbol index on payline
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.clientHeight;
      if (h > 20) setCellHeight(Math.round(h / 2.25));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Position strips cleanly when idle or resized
  const applyStripTransform = (reelIdx: number, floatIndex: number, blurPx: number) => {
    const strip = stripRefs.current[reelIdx];
    const vp = viewportRef.current;
    if (!strip || !vp) return;
    const centerOffset = vp.clientHeight / 2 - cellHeight / 2;
    const wrapped = ((floatIndex % SYM_COUNT) + SYM_COUNT) % SYM_COUNT;
    // Keep index in middle copy (copy 1..2) so top and bottom always have icons
    const y = centerOffset - (wrapped + SYM_COUNT) * cellHeight;
    strip.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    strip.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
  };

  useEffect(() => {
    if (!spinning) {
      for (let i = 0; i < 3; i++) {
        applyStripTransform(i, currentPosRef.current[i], 0);
      }
    }
  });

  useEffect(() => {
    if (!spinning || spinId === 0) return;

    const targetIndices = outcome.reels.map((sym) => {
      const idx = REEL_STRIP.indexOf(sym);
      return idx >= 0 ? idx : 0;
    });

    const startPos = [...currentPosRef.current];
    const totalRotations = [3 * SYM_COUNT, 4 * SYM_COUNT, 5 * SYM_COUNT];
    const finalTargets = [0, 1, 2].map((i) => {
      const curMod = ((startPos[i] % SYM_COUNT) + SYM_COUNT) % SYM_COUNT;
      const delta = (targetIndices[i] - curMod + SYM_COUNT) % SYM_COUNT;
      return startPos[i] + totalRotations[i] + delta;
    });

    const stopped = [false, false, false];
    const lastTick = [Math.floor(startPos[0]), Math.floor(startPos[1]), Math.floor(startPos[2])];
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      let allDone = true;

      for (let i = 0; i < 3; i++) {
        const stopAt = REEL_STOP_MS[i];
        if (elapsed < stopAt) {
          allDone = false;
          const t = elapsed / stopAt;
          // Fast weighted spin with subtle deceleration before spring latch
          const ease = 1 - Math.pow(1 - t, 2.35);
          const pos = startPos[i] + (finalTargets[i] - startPos[i]) * ease;
          const speed = (1 - t) * 5.2;
          const blur = Math.min(4.2, speed > 0.6 ? speed * 0.72 : 0);
          applyStripTransform(i, pos, blur);
          const floorIdx = Math.floor(pos);
          if (floorIdx !== lastTick[i]) {
            lastTick[i] = floorIdx;
            if (i === 0 || (i === 1 && stopped[0]) || (i === 2 && stopped[1])) {
              soundEngine.playReelTick(i);
            }
          }
        } else if (elapsed < stopAt + 220) {
          allDone = false;
          if (!stopped[i]) {
            stopped[i] = true;
            currentPosRef.current[i] = targetIndices[i];
            soundEngine.playReelStop(i);
          }
          // Underdamped spring bounce overshoot (mechanical detent feel)
          const bt = (elapsed - stopAt) / 220;
          const bounce = Math.sin(bt * Math.PI * 2.1) * Math.exp(-bt * 4.5) * 0.24;
          applyStripTransform(i, targetIndices[i] + bounce, 0);
        } else {
          if (!stopped[i]) {
            stopped[i] = true;
            currentPosRef.current[i] = targetIndices[i];
            soundEngine.playReelStop(i);
          }
          applyStripTransform(i, targetIndices[i], 0);
        }
      }

      if (!allDone) {
        rafId = requestAnimationFrame(step);
      } else {
        onSpinCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [spinning, spinId, outcome]);

  return (
    <section className="reel-housing" aria-label="Mechanical three-reel slot display">
      <Screw className="screw-tl" angle={38} />
      <Screw className="screw-tr" angle={-18} />
      <Screw className="screw-bl" angle={12} />
      <Screw className="screw-br" angle={-46} />

      <div className="reel-viewport" ref={viewportRef}>
        <span className="payline-tri payline-tri--left" aria-hidden="true" />
        <span className="payline-tri payline-tri--right" aria-hidden="true" />
        <span className="payline-wire" aria-hidden="true" />

        {[0, 1, 2].map((reelIdx) => (
          <div className="reel-drum" key={reelIdx}>
            <div
              className="reel-strip"
              ref={(el) => {
                stripRefs.current[reelIdx] = el;
              }}
            >
              {LOOP_STRIP.map((sym, cellIdx) => (
                <div
                  className="reel-cell"
                  key={`${reelIdx}-${cellIdx}`}
                  style={{ height: `${cellHeight}px` }}
                >
                  <img
                    className="reel-icon"
                    src={ASSET_URLS.reelIcons[sym]}
                    alt=""
                    draggable={false}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="reel-glass" aria-hidden="true" />

        {showBonusFlash && (
          <div className="reel-bonus-flash" role="status" aria-live="assertive">
            <span className="reel-bonus-badge">{outcome.banner}</span>
          </div>
        )}
      </div>
    </section>
  );
};
