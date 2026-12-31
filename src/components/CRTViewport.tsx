import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { AUDIBLE_MAP, AUDIBLES } from '../data/gameContent';
import type {
  AudibleId,
  BonusOutcome,
  EdCutscene,
  GamePhase,
  ImpactCrack,
} from '../types/game';
import type { LoadedCanvasAssets } from '../utils/assetLoader';
import { CrackedGlassOverlay } from './CrackedGlassOverlay';
import { PolaroidSticker } from './PolaroidSticker';

export interface PlayOutcomeEvent {
  kind: 'choke' | 'early' | 'btc';
  chargePct: number;
  releaseGapSec: number;
  audible: AudibleId;
}

interface CRTViewportProps {
  assets: LoadedCanvasAssets | null;
  phase: GamePhase;
  spinNumber: number;
  outcome: BonusOutcome;
  audible: AudibleId;
  triedAudibles: AudibleId[];
  activeCutscene: EdCutscene | null;
  showAudibleStrip: boolean;
  holdingThrow: boolean;
  chokeTargetPct: number;
  crack: ImpactCrack | null;
  isDegaussing: boolean;
  onSelectAudible: (id: AudibleId) => void;
  onConfirmSnap: () => void;
  onSkipCutscene: () => void;
  onCanvasInsertBill: () => void;
  onCanvasThrowDown: () => void;
  onCanvasThrowUp: () => void;
  onImpactStart: (xPct: number, yPct: number, isGreen: boolean) => void;
  onPlayResult: (evt: PlayOutcomeEvent) => void;
  onBtcImpactComplete: () => void;
  onOpenReceiptModal: () => void;
  onInspectPolaroid: () => void;
}

interface SubState {
  phaseStart: number;
  charge: number;
  lastStepAt: number;
  pumpFaked: boolean;
  pumpFakeStart: number;
  seqMode:
    | 'none'
    | 'underthrow'
    | 'punch_windup'
    | 'slant_release'
    | 'rollout_pan'
    | 'teammate_spin'
    | 'hitstop'
    | 'post_impact'
    | 'btc_furious'
    | 'btc_static'
    | 'btc_lunge';
  seqStart: number;
  frozenCharge: number;
  shakeAmp: number;
  shakeAngle: number;
  impactFired: boolean;
  resultFired: boolean;
  flashFrames: number;
  flashGreen: boolean;
  lastPlayedKind: 'choke' | 'early' | 'btc';
  lastReleaseGap: number;
  hitstopBurstX: number;
  hitstopBurstY: number;
  pendingPayoutBanner: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawComicBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  strokeColor: string
) {
  ctx.save();
  ctx.beginPath();
  const spikes = 14;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i / (spikes * 2)) * Math.PI * 2;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();
  ctx.restore();
}

function drawThrowArcMeter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chargePct: number,
  labelOverride?: string
) {
  const cx = w * 0.30;
  const cy = h * 0.44;
  const radius = Math.min(w, h) * 0.30;
  const startA = -Math.PI * 0.88;
  const endA = -Math.PI * 0.26;
  const totalSpan = endA - startA;

  ctx.save();
  // Dark housing backplate
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA - 0.05, endA + 0.05);
  ctx.strokeStyle = 'rgba(16, 9, 3, 0.88)';
  ctx.lineWidth = h * 0.088;
  ctx.lineCap = 'butt';
  ctx.stroke();

  // Thin brass outline rim
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA - 0.035, endA + 0.035);
  ctx.strokeStyle = 'rgba(232, 185, 84, 0.72)';
  ctx.lineWidth = h * 0.068;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA - 0.03, endA + 0.03);
  ctx.strokeStyle = '#1b0f05';
  ctx.lineWidth = h * 0.056;
  ctx.stroke();

  // Segmented bar with unmistakable BRIGHT GREEN 95-100% TD TARGET ZONE
  const segments = 20;
  const filled = Math.ceil((Math.min(100, Math.max(0, chargePct)) / 100) * segments);
  for (let i = 0; i < segments; i++) {
    const a0 = startA + (i / segments) * totalSpan + 0.005;
    const a1 = startA + ((i + 1) / segments) * totalSpan - 0.005;
    const isTdZone = i >= 18; // >= 95%
    ctx.beginPath();
    ctx.arc(cx, cy, radius, a0, a1);
    if (isTdZone) {
      ctx.strokeStyle = i < filled ? '#69ff88' : 'rgba(68, 224, 98, 0.62)';
    } else if (i < filled) {
      if (i >= 15) ctx.strokeStyle = '#ff6b24';
      else if (i >= 10) ctx.strokeStyle = '#ffa41a';
      else ctx.strokeStyle = '#ffd147';
    } else {
      ctx.strokeStyle = 'rgba(92, 58, 22, 0.42)';
    }
    ctx.lineWidth = h * 0.044;
    ctx.stroke();
  }

  // Crisp white notch at 95% TD threshold + label
  const notchA = startA + 0.90 * totalSpan;
  const nx1 = cx + Math.cos(notchA) * (radius - h * 0.045);
  const ny1 = cy + Math.sin(notchA) * (radius - h * 0.045);
  const nx2 = cx + Math.cos(notchA) * (radius + h * 0.045);
  const ny2 = cy + Math.sin(notchA) * (radius + h * 0.045);
  ctx.beginPath();
  ctx.moveTo(nx1, ny1);
  ctx.lineTo(nx2, ny2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tdX = cx + Math.cos(endA + 0.03) * (radius + h * 0.025);
  const tdY = cy + Math.sin(endA + 0.03) * (radius + h * 0.025);
  ctx.font = `800 ${Math.round(h * 0.056)}px "Barlow Condensed", Impact, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#061f0b';
  ctx.strokeText('TD!', tdX, tdY);
  ctx.fillStyle = '#7dff97';
  ctx.fillText('TD!', tdX, tdY);

  // Header readout
  const topText = `THROW: ${Math.round(chargePct)}%`;
  ctx.font = `800 ${Math.round(h * 0.068)}px "Barlow Condensed", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#160902';
  ctx.strokeText(topText, cx, cy - radius * 0.98);
  ctx.fillStyle = chargePct >= 86 ? '#ffdf6b' : '#fff0c4';
  ctx.fillText(topText, cx, cy - radius * 0.98);

  // Action callout + live #99 rush distance radar
  const callout = labelOverride ?? (chargePct >= 86 ? 'AIM FOR 95% TD!' : 'KEEP HOLDING!');
  ctx.font = `800 ${Math.round(h * 0.054)}px "Barlow Condensed", Impact, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.strokeText(callout, cx + w * 0.02, cy - radius * 0.66);
  ctx.fillStyle = chargePct >= 86 ? '#ff6438' : '#7eff97';
  ctx.fillText(callout, cx + w * 0.02, cy - radius * 0.66);

  if (!labelOverride) {
    const ydsLeft = Math.max(0.5, (1 - chargePct / 100) * 8.5).toFixed(1);
    const radarW = w * 0.34;
    const radarH = h * 0.056;
    const rx = w * 0.04;
    const ry = cy - radius * 0.44;
    drawRoundedRect(ctx, rx, ry, radarW, radarH, 4);
    ctx.fillStyle = 'rgba(20, 8, 4, 0.86)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = Number(ydsLeft) < 2.2 ? '#ff4636' : 'rgba(255, 204, 92, 0.55)';
    ctx.stroke();

    ctx.font = `700 ${Math.round(h * 0.036)}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = Number(ydsLeft) < 2.2 ? '#ff7d70' : '#ffd870';
    ctx.fillText(`#99 RUSH: ${ydsLeft} YDS`, rx + radarW / 2, ry + radarH / 2 + 1);
  }

  ctx.restore();
}

function drawArcadeBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  subtitle?: string,
  accent = '#ffcf48',
  bg = 'rgba(20, 9, 4, 0.88)',
  yRatio = 0.50
) {
  ctx.save();
  const bw = w * 0.90;
  const bh = subtitle ? h * 0.23 : h * 0.14;
  const bx = (w - bw) / 2;
  const by = h * yRatio - bh / 2;

  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxTextW = bw * 0.92;
  let titlePx = Math.round(h * 0.086);
  ctx.font = `800 ${titlePx}px "Barlow Condensed", Impact, sans-serif`;
  while (titlePx > 14 && ctx.measureText(title).width > maxTextW) {
    titlePx -= 2;
    ctx.font = `800 ${titlePx}px "Barlow Condensed", Impact, sans-serif`;
  }
  ctx.lineWidth = Math.max(3, Math.round(titlePx * 0.16));
  ctx.strokeStyle = '#0e0502';
  const titleY = subtitle ? by + bh * 0.39 : by + bh * 0.52;
  ctx.strokeText(title, w / 2, titleY, maxTextW);
  ctx.fillStyle = accent;
  ctx.fillText(title, w / 2, titleY, maxTextW);

  if (subtitle) {
    let subPx = Math.round(h * 0.045);
    ctx.font = `700 ${subPx}px "Share Tech Mono", monospace`;
    while (subPx > 10 && ctx.measureText(subtitle).width > maxTextW) {
      subPx -= 1;
      ctx.font = `700 ${subPx}px "Share Tech Mono", monospace`;
    }
    ctx.fillStyle = '#fff5de';
    ctx.fillText(subtitle, w / 2, by + bh * 0.76, maxTextW);
  }
  ctx.restore();
}

export const CRTViewport: React.FC<CRTViewportProps> = ({
  assets,
  phase,
  spinNumber,
  outcome,
  audible,
  triedAudibles,
  activeCutscene,
  showAudibleStrip,
  holdingThrow,
  chokeTargetPct,
  crack,
  isDegaussing,
  onSelectAudible,
  onConfirmSnap,
  onSkipCutscene,
  onCanvasInsertBill,
  onCanvasThrowDown,
  onCanvasThrowUp,
  onImpactStart,
  onPlayResult,
  onBtcImpactComplete,
  onOpenReceiptModal,
  onInspectPolaroid,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    assets,
    phase,
    spinNumber,
    outcome,
    audible,
    activeCutscene,
    holdingThrow,
    chokeTargetPct,
    onImpactStart,
    onPlayResult,
    onBtcImpactComplete,
  });
  propsRef.current = {
    assets,
    phase,
    spinNumber,
    outcome,
    audible,
    activeCutscene,
    holdingThrow,
    chokeTargetPct,
    onImpactStart,
    onPlayResult,
    onBtcImpactComplete,
  };

  const stateRef = useRef<SubState>({
    phaseStart: performance.now(),
    charge: 0,
    lastStepAt: 0,
    pumpFaked: false,
    pumpFakeStart: 0,
    seqMode: 'none',
    seqStart: 0,
    frozenCharge: 0,
    shakeAmp: 0,
    shakeAngle: 0,
    impactFired: false,
    resultFired: false,
    flashFrames: 0,
    flashGreen: false,
    lastPlayedKind: 'choke',
    lastReleaseGap: 0.02,
    hitstopBurstX: 0.44,
    hitstopBurstY: 0.50,
    pendingPayoutBanner: false,
  });

  const prevPhaseRef = useRef<GamePhase>(phase);
  const prevHoldRef = useRef<boolean>(holdingThrow);

  useEffect(() => {
    const st = stateRef.current;
    const now = performance.now();

    if (phase !== prevPhaseRef.current) {
      prevPhaseRef.current = phase;
      st.phaseStart = now;

      if (phase === 'CHARGING_THROW') {
        st.charge = 0;
        st.lastStepAt = now;
        st.pumpFaked = false;
        st.pumpFakeStart = 0;
        st.seqMode = 'none';
        st.impactFired = false;
        st.resultFired = false;
        st.pendingPayoutBanner = false;
        soundEngine.startThrowTension();
      } else if (phase === 'BTC_BREACH') {
        st.seqMode = 'btc_furious';
        st.seqStart = now;
        st.impactFired = false;
        st.resultFired = false;
        st.lastPlayedKind = 'btc';
        st.shakeAmp = 8;
        st.pendingPayoutBanner = false;
        soundEngine.stopThrowTension();
      } else if (
        phase === 'IDLE_INSERT_BILL' ||
        phase === 'FEEDING_BILL' ||
        phase === 'SPINNING_REELS' ||
        phase === 'BONUS_TRIGGER' ||
        phase === 'ED_CUTSCENE' ||
        phase === 'PRE_SNAP_READY' ||
        phase === 'SELECT_AUDIBLE'
      ) {
        st.seqMode = 'none';
        st.pendingPayoutBanner = false;
        st.shakeAmp = 0;
        st.charge = 0;
        soundEngine.stopThrowTension();
      }
    }

    if (
      phase === 'CHARGING_THROW' &&
      prevHoldRef.current &&
      !holdingThrow &&
      st.seqMode === 'none'
    ) {
      soundEngine.stopThrowTension();
      const ch = st.charge;
      if (ch < 86) {
        st.seqMode = 'underthrow';
        st.seqStart = now;
        st.frozenCharge = Math.max(12, ch);
        st.lastPlayedKind = 'early';
        st.lastReleaseGap = Number(((95 - ch) * 0.015).toFixed(2));
        soundEngine.playUnderthrowWobble();
      } else {
        triggerChokeSequence(st, now, propsRef.current.audible, ch);
      }
    }
    prevHoldRef.current = holdingThrow;
  }, [phase, holdingThrow]);

  const triggerChokeSequence = (
    st: SubState,
    now: number,
    activeAudible: AudibleId,
    chargePct: number
  ) => {
    st.frozenCharge = chargePct;
    st.lastPlayedKind = 'choke';
    st.lastReleaseGap = Number((0.01 + (chargePct % 3) * 0.01).toFixed(2));
    st.seqStart = now;
    soundEngine.stopThrowTension();

    if (activeAudible === 'QUICK_SLANT') {
      st.seqMode = 'slant_release';
      soundEngine.playPumpFakeWhoosh();
    } else if (activeAudible === 'MAX_PROTECT') {
      st.seqMode = 'teammate_spin';
      soundEngine.playFootstep(0.9);
    } else if (activeAudible === 'ROLL_OUT') {
      st.seqMode = 'rollout_pan';
      soundEngine.playPumpFakeWhoosh();
    } else {
      st.seqMode = 'punch_windup';
      soundEngine.playFootstep(1.0);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.max(100, Math.round(rect.width * dpr));
      const nh = Math.max(80, Math.round(rect.height * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const beginHitstop = (st: SubState, now: number, isGreen: boolean, bx: number, by: number) => {
      st.seqMode = 'hitstop';
      st.seqStart = now;
      st.hitstopBurstX = bx;
      st.hitstopBurstY = by;
      st.shakeAmp = isGreen ? 19 : 16;
      st.shakeAngle = Math.random() * Math.PI * 2;
      st.flashFrames = 2;
      st.flashGreen = isGreen;
      if (!st.impactFired) {
        st.impactFired = true;
        soundEngine.playKnockoutImpact();
        propsRef.current.onImpactStart(bx * 100, by * 100, isGreen);
      }
    };

    const drawCover = (img: HTMLImageElement, w: number, h: number, zoom = 1.0, panX = 0, panY = 0) => {
      const imgAspect = img.width / img.height;
      let dw = w * zoom;
      let dh = dw / imgAspect;
      if (dh < h * zoom) {
        dh = h * zoom;
        dw = dh * imgAspect;
      }
      const ox = (w - dw) / 2 + panX;
      const oy = (h - dh) / 2 + panY;
      ctx.drawImage(img, ox, oy, dw, dh);
      return { ox, oy, dw, dh };
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const p = propsRef.current;
      const st = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;

      if (flashRef.current) {
        if (st.flashFrames > 0) {
          st.flashFrames--;
          flashRef.current.className = st.flashGreen
            ? 'crt-flash crt-flash--green'
            : 'crt-flash crt-flash--white';
        } else if (flashRef.current.className !== 'crt-flash') {
          flashRef.current.className = 'crt-flash';
        }
      }

      let sx = 0;
      let sy = 0;
      if (st.shakeAmp > 0.25) {
        sx = Math.cos(st.shakeAngle) * st.shakeAmp * (Math.random() > 0.5 ? 1 : -1) * (w / 420);
        sy = Math.sin(st.shakeAngle) * st.shakeAmp * (Math.random() > 0.5 ? 1 : -1) * (h / 320);
        st.shakeAngle += 2.1;
        st.shakeAmp *= Math.pow(0.03, dt);
      } else {
        st.shakeAmp = 0;
      }

      ctx.save();
      ctx.fillStyle = '#08100a';
      ctx.fillRect(0, 0, w, h);

      if (!p.assets) {
        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.translate(sx, sy);

      const {
        fieldBg,
        qbHands,
        linemanRush,
        linemanPunch,
        linemanTeammate,
        edCctvRant,
        edCctvChart,
        edCctvFurious,
        edCctvTackle,
      } = p.assets;
      const tSec = now * 0.001;
      const pElapsed = (now - st.phaseStart) * 0.001;

      const drawField = (zoom = 1.04, panX = 0, bobY = 0) => {
        const res = drawCover(fieldBg, w, h, zoom, panX, bobY);
        const sbPulse = 0.16 + 0.12 * Math.sin(tSec * 5.2);
        const sbX = res.ox + res.dw * 0.50;
        const sbY = res.oy + res.dh * 0.14;
        const grad = ctx.createRadialGradient(sbX, sbY, 2, sbX, sbY, res.dw * 0.13);
        grad.addColorStop(0, `rgba(255, 224, 110, ${sbPulse.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 190, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sbX, sbY, res.dw * 0.13, 0, Math.PI * 2);
        ctx.fill();

        const rx = res.ox + res.dw * 0.345;
        const ry = res.oy + res.dh * 0.455;
        const ringR = res.dw * (0.042 + 0.008 * Math.sin(tSec * 8));
        ctx.strokeStyle = `rgba(255, 220, 88, ${(0.28 + 0.25 * Math.sin(tSec * 8)).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, w * 0.004);
        ctx.beginPath();
        ctx.arc(rx, ry, ringR, 0, Math.PI * 2);
        ctx.stroke();
      };

      const drawHands = (offsetX = 0, offsetY = 0, shake = 0, tilt = 0) => {
        const hw = w * 1.02;
        const hh = hw * (qbHands.height / qbHands.width);
        const hx = (w - hw) / 2 + offsetX + (Math.random() - 0.5) * shake;
        const hy = h - hh * 0.86 + offsetY + (Math.random() - 0.5) * shake;
        ctx.save();
        ctx.translate(w / 2, h);
        ctx.rotate(tilt);
        ctx.translate(-w / 2, -h);
        ctx.drawImage(qbHands, hx, hy, hw, hh);
        ctx.restore();
      };

      // ================================================================
      // FULL-CRT ED CCTV HIJACK CUTSCENE
      // ================================================================
      if (p.phase === 'ED_CUTSCENE' && p.activeCutscene) {
        const cs = p.activeCutscene;
        const img =
          cs.image === 'furious'
            ? edCctvFurious
            : cs.image === 'chart'
              ? edCctvChart
              : edCctvRant;
        const jitterX = Math.sin(tSec * 32) * (cs.image === 'furious' ? 4 : 1.5);
        const jitterY = Math.cos(tSec * 27) * (cs.image === 'furious' ? 3 : 1);
        drawCover(img, w, h, 1.04 + Math.sin(tSec * 2) * 0.015, jitterX, jitterY);

        // Green phosphor tint & rolling CCTV sync bar
        ctx.fillStyle = 'rgba(10, 42, 16, 0.22)';
        ctx.fillRect(0, 0, w, h);
        const barY = (now * 0.18) % h;
        ctx.fillStyle = 'rgba(130, 255, 155, 0.18)';
        ctx.fillRect(0, barY, w, h * 0.07);

        // Top-left hijack header pill
        drawRoundedRect(ctx, w * 0.03, h * 0.035, w * 0.56, h * 0.095, 5);
        ctx.fillStyle = 'rgba(4, 22, 8, 0.90)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#6eff8a';
        ctx.stroke();
        ctx.font = `700 ${Math.round(h * 0.044)}px "Share Tech Mono", monospace`;
        ctx.fillStyle = '#a8ffb8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cs.header, w * 0.055, h * 0.084, w * 0.51);

        // Optional volume fail badge
        if (cs.badge) {
          drawRoundedRect(ctx, w * 0.03, h * 0.15, w * 0.52, h * 0.09, 4);
          ctx.fillStyle = 'rgba(78, 12, 8, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#ff6b5e';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = `800 ${Math.round(h * 0.046)}px "Barlow Condensed", Impact, sans-serif`;
          ctx.fillStyle = '#ffd6d1';
          ctx.fillText(cs.badge, w * 0.055, h * 0.197, w * 0.47);
        }

        // Large readable wrapped dialogue box at bottom of CRT
        const boxW = w * 0.94;
        const boxH = h * 0.30;
        const bx = w * 0.03;
        const by = h - boxH - h * 0.04;
        drawRoundedRect(ctx, bx, by, boxW, boxH, 8);
        ctx.fillStyle = 'rgba(4, 18, 7, 0.94)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#75ff92';
        ctx.stroke();

        const fontPx = Math.round(h * 0.062);
        ctx.font = `700 ${fontPx}px "Share Tech Mono", monospace`;
        const lines = wrapLines(ctx, cs.line, boxW - w * 0.07).slice(0, 3);
        ctx.fillStyle = '#d4ffdc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lineH = fontPx * 1.24;
        const startY = by + boxH / 2 - ((lines.length - 1) * lineH) / 2;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, w / 2, startY + idx * lineH, boxW - w * 0.05);
        });

        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      // ================================================================
      // ENHANCED MULTI-BEAT BTC BREACH EASTER EGG
      // ================================================================
      if (p.phase === 'BTC_BREACH') {
        const seqElapsed = now - st.seqStart;
        if (st.seqMode === 'btc_furious') {
          drawCover(edCctvFurious, w, h, 1.08 + Math.sin(tSec * 45) * 0.02, Math.sin(tSec * 55) * 5, 0);
          ctx.fillStyle = 'rgba(10, 40, 16, 0.30)';
          ctx.fillRect(0, 0, w, h);
          drawArcadeBanner(
            ctx,
            w,
            h,
            'MAGIC BEANS?!',
            'DID YOU JUST PAY 0.002 BTC?!',
            '#8aff9e',
            'rgba(4, 22, 8, 0.92)',
            0.76
          );
          if (seqElapsed > 760) {
            st.seqMode = 'btc_static';
            st.seqStart = now;
          }
        } else if (st.seqMode === 'btc_static') {
          ctx.fillStyle = '#041407';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 22; i++) {
            const y = Math.random() * h;
            const bh = 2 + Math.random() * 16;
            ctx.fillStyle = `rgba(110, 255, 138, ${(0.12 + Math.random() * 0.35).toFixed(2)})`;
            ctx.fillRect(0, y, w, bh);
          }
          drawArcadeBanner(
            ctx,
            w,
            h,
            'CAM-04 SIGNAL LOST',
            'ED LEFT HIS BARSTOOL!',
            '#75ff92',
            'rgba(4, 24, 9, 0.92)',
            0.50
          );
          if (seqElapsed > 420) {
            st.seqMode = 'btc_lunge';
            st.seqStart = now;
            soundEngine.playFootstep(1.2);
          }
        } else if (st.seqMode === 'btc_lunge') {
          const lt = Math.min(1, seqElapsed / 420);
          const ease = Math.pow(lt, 2.1);
          drawField(1.05 + ease * 0.14, 0, 0);
          ctx.fillStyle = `rgba(8, 36, 14, ${(0.45 + ease * 0.15).toFixed(2)})`;
          ctx.fillRect(0, 0, w, h);

          const ew = w * (0.34 + ease * 0.88);
          const eh = ew * (edCctvTackle.height / edCctvTackle.width);
          ctx.drawImage(edCctvTackle, (w - ew) / 2, h * 0.48 - eh / 2 + ease * h * 0.05, ew, eh);
          drawArcadeBanner(ctx, w, h, 'SHOW ME THE HQ!!', undefined, '#8aff9e', 'rgba(5, 24, 10, 0.88)', 0.17);

          if (lt >= 1) {
            beginHitstop(st, now, true, 0.5, 0.48);
          }
        } else if (st.seqMode === 'hitstop') {
          drawField(1.18, 0, 0);
          ctx.fillStyle = 'rgba(10, 42, 16, 0.55)';
          ctx.fillRect(0, 0, w, h);
          const ew = w * 1.24;
          const eh = ew * (edCctvTackle.height / edCctvTackle.width);
          ctx.drawImage(edCctvTackle, (w - ew) / 2, h * 0.50 - eh / 2, ew, eh);
          drawComicBurst(ctx, w * 0.5, h * 0.48, w * 0.38, w * 0.14, 'rgba(195, 255, 205, 0.9)', '#0c3012');

          if (seqElapsed >= 70) {
            st.seqMode = 'post_impact';
            st.seqStart = now;
            st.shakeAmp = 18;
          }
        } else {
          drawField(1.12, 0, 0);
          ctx.fillStyle = 'rgba(7, 28, 12, 0.62)';
          ctx.fillRect(0, 0, w, h);
          const ew = w * 0.90;
          const eh = ew * (edCctvTackle.height / edCctvTackle.width);
          ctx.drawImage(edCctvTackle, (w - ew) / 2, h * 0.34 - eh / 2, ew, eh);

          if (seqElapsed > 460 && !st.resultFired) {
            st.resultFired = true;
            st.pendingPayoutBanner = true;
            p.onBtcImpactComplete();
          }
          if (st.pendingPayoutBanner) {
            drawArcadeBanner(
              ctx,
              w,
              h,
              '0.002 BTC REJECTED',
              'PAYOUT: $0.00 | NO HQ FOUND',
              '#8aff9e',
              'rgba(4, 22, 8, 0.92)',
              0.62
            );
          }
        }
        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      // ================================================================
      // IDLE / FEEDING / SPINNING / BONUS / PLAYBOOK / PRE-SNAP
      // ================================================================
      if (
        p.phase === 'IDLE_INSERT_BILL' ||
        p.phase === 'FEEDING_BILL' ||
        p.phase === 'SPINNING_REELS'
      ) {
        const swayX = Math.sin(tSec * 0.9) * (w * 0.015);
        const swayY = Math.cos(tSec * 1.4) * (h * 0.01);
        drawField(1.06, swayX, swayY);
        drawHands(swayX * 0.4, Math.sin(tSec * 1.8) * 3, 0, Math.sin(tSec * 0.9) * 0.01);

        if (p.phase === 'SPINNING_REELS') {
          drawArcadeBanner(ctx, w, h, 'SPINNING REELS...', 'CHECKING 44% WIN ODDS', '#ffd45e', 'rgba(20, 10, 4, 0.86)', 0.44);
        } else if (p.phase === 'FEEDING_BILL') {
          drawArcadeBanner(ctx, w, h, '$250 ACCEPTED', 'RIGGING POCKET...', '#69ff88', 'rgba(6, 22, 10, 0.90)', 0.44);
        } else {
          drawArcadeBanner(
            ctx,
            w,
            h,
            p.spinNumber === 0 ? 'STEP 1: TAP $250 BILL' : 'TAP $250 FOR NEXT DRIVE',
            'AIM FOR 95% TD ZONE TO WIN $75',
            '#ffcf48',
            'rgba(18, 9, 3, 0.88)',
            0.42
          );
        }
        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      if (p.phase === 'BONUS_TRIGGER') {
        drawField(1.08, 0, 0);
        ctx.save();
        ctx.translate(w / 2, h * 0.44);
        ctx.rotate(tSec * 1.6);
        for (let i = 0; i < 12; i++) {
          ctx.rotate((Math.PI * 2) / 12);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 212, 82, 0.14)' : 'rgba(255, 130, 32, 0.06)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-w * 0.12, -h * 0.9);
          ctx.lineTo(w * 0.12, -h * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        drawHands(0, Math.sin(tSec * 10) * 3, 1.5, 0);
        drawArcadeBanner(ctx, w, h, p.outcome.banner, p.outcome.oddsLabel, '#ffe066', 'rgba(24, 9, 3, 0.9)', 0.44);
        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      if (p.phase === 'SELECT_AUDIBLE' || p.phase === 'PRE_SNAP_READY') {
        const swayX = Math.sin(tSec * 1.6) * (w * 0.012);
        drawField(1.06, swayX, 0);

        const rw = w * 0.19;
        const rh = rw * (linemanRush.height / linemanRush.width);
        ctx.drawImage(linemanRush, w * 0.56 + swayX * 0.5, h * 0.42 - rh * 0.35, rw, rh);
        drawHands(swayX * 0.3, Math.sin(tSec * 3.2) * 2.5, 0, 0);

        if (p.phase === 'PRE_SNAP_READY') {
          drawArcadeBanner(
            ctx,
            w,
            h,
            'HOLD AMBER TO THROW',
            'RELEASE IN GREEN 95% TD ZONE!',
            '#ffcf48',
            'rgba(18, 9, 3, 0.88)',
            0.30
          );
        } else {
          drawArcadeBanner(
            ctx,
            w,
            h,
            'CALL YOUR PLAY',
            `${AUDIBLE_MAP[p.audible].label}: ${AUDIBLE_MAP[p.audible].tacticTag.toUpperCase()}`,
            '#ffcf48',
            'rgba(18, 9, 3, 0.86)',
            0.26
          );
        }
        ctx.restore();
        rafId = requestAnimationFrame(render);
        return;
      }

      // ================================================================
      // CHARGING THROW & AUDIBLE SABOTAGE SEQUENCES
      // ================================================================
      if (p.phase === 'CHARGING_THROW') {
        if (st.seqMode === 'none') {
          const chargeSpeed = p.audible === 'QUICK_SLANT' ? 68 : 54;
          st.charge = Math.min(100, st.charge + dt * chargeSpeed);
          soundEngine.updateThrowTension(st.charge / 100);

          const isPumpPause = p.audible === 'PUMP_FAKE' && st.charge >= 64 && st.charge <= 78;
          if (p.audible === 'PUMP_FAKE' && st.charge >= 64 && !st.pumpFaked) {
            st.pumpFaked = true;
            st.pumpFakeStart = now;
            soundEngine.playPumpFakeWhoosh();
          }

          const stepInterval = Math.max(150, 360 - st.charge * 2.2);
          if (!isPumpPause && now - st.lastStepAt > stepInterval) {
            st.lastStepAt = now;
            soundEngine.playFootstep(st.charge / 100);
          }

          const bob = isPumpPause ? 0 : Math.sin(pElapsed * (10 + st.charge * 0.14)) * (h * 0.014);
          drawField(1.06 + (st.charge / 100) * 0.10, 0, bob * 0.6);

          const rushBase = Math.pow(st.charge / 100, 1.45);
          const rushProgress = isPumpPause ? 0.48 : rushBase;
          const lw = w * (0.20 + rushProgress * 0.46);
          const lh = lw * (linemanRush.height / linemanRush.width);
          const nodY = isPumpPause ? Math.sin((now - st.pumpFakeStart) * 0.025) * h * 0.022 : Math.abs(bob) * 1.4;
          ctx.drawImage(linemanRush, w * 0.56 - lw * 0.34, h * 0.48 - lh * 0.38 + nodY, lw, lh);

          if (isPumpPause) {
            drawArcadeBanner(ctx, w, h, 'NICE FAKE.', undefined, '#fff0b3', 'rgba(18, 9, 3, 0.85)', 0.24);
          }

          const pumpDip = isPumpPause ? -h * 0.06 : 0;
          const cockY = (st.charge / 100) * h * 0.04 + pumpDip;
          const handShake = st.charge > 65 ? (st.charge - 65) * 0.14 : 0;
          drawHands(0, cockY, handShake, -(st.charge / 100) * 0.03);

          drawThrowArcMeter(ctx, w, h, st.charge);

          if (st.charge >= p.chokeTargetPct) {
            triggerChokeSequence(st, now, p.audible, st.charge);
          }
        } else if (st.seqMode === 'underthrow') {
          const se = now - st.seqStart;
          const pt = Math.min(1, se / 1000);
          drawField(1.06 + pt * 0.06, 0, 0);

          const bx = w * (0.64 - pt * 0.28);
          const by = h * (0.72 - Math.sin(pt * Math.PI) * 0.22 + pt * 0.06);
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(pt * Math.PI * 6);
          const s = 1 - pt * 0.42;
          ctx.scale(s, s);
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 0.06, h * 0.042, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#8a3c19';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#1d0a03';
          ctx.stroke();
          ctx.restore();

          const lw = w * (0.28 + pt * 0.36);
          const lh = lw * (linemanRush.height / linemanRush.width);
          ctx.drawImage(linemanRush, w * 0.56 - lw * 0.38, h * 0.44 - lh * 0.35, lw, lh);
          drawHands(0, h * 0.09, 0, 0.04);

          drawArcadeBanner(ctx, w, h, 'TOO EARLY!', 'SHORT OF #13 (86.0% ACC)', '#ff9c42', 'rgba(24, 10, 4, 0.90)', 0.26);

          if (pt >= 1) {
            st.seqMode = 'punch_windup';
            st.seqStart = now;
            soundEngine.playFootstep(1.1);
          }
        } else if (st.seqMode === 'slant_release') {
          const se = now - st.seqStart;
          const pt = Math.min(1, se / 190);
          drawField(1.14, 0, 0);

          const ballX = w * (0.62 - pt * 0.16);
          const ballY = h * (0.72 - pt * 0.24);
          ctx.save();
          ctx.translate(ballX, ballY);
          ctx.rotate(-0.4 + pt * 0.8);
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 0.068, h * 0.045, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#92401c';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#180a04';
          ctx.stroke();
          ctx.restore();

          const pw = w * (0.58 + pt * 0.34);
          const ph = pw * (linemanPunch.height / linemanPunch.width);
          ctx.drawImage(linemanPunch, w * 0.62 - pw * 0.48, h * 0.56 - ph * 0.48, pw, ph);
          drawArcadeBanner(ctx, w, h, se < 120 ? "IT'S OUT!" : 'DENIED!', undefined, '#ffdf66', 'rgba(20, 8, 3, 0.88)', 0.22);

          if (se >= 210) beginHitstop(st, now, false, 0.46, 0.48);
        } else if (st.seqMode === 'teammate_spin') {
          const se = now - st.seqStart;
          const pt = Math.min(1, se / 290);
          const spinScaleX = pt < 0.45 ? Math.cos((pt / 0.45) * Math.PI * 0.5) : 1;
          drawField(1.14, -pt * w * 0.06, 0);
          drawHands(-pt * w * 0.06, h * 0.04, 4, -0.05);

          const tw = w * (0.52 + pt * 0.40);
          const th = tw * (linemanTeammate.height / linemanTeammate.width);
          ctx.save();
          ctx.translate(w * (0.28 + pt * 0.24), h * 0.56);
          ctx.scale(Math.max(0.25, Math.abs(spinScaleX)), 1);
          ctx.drawImage(linemanTeammate, -tw / 2, -th / 2, tw, th);
          ctx.restore();

          drawArcadeBanner(ctx, w, h, 'MY BAD QB!!', 'MAX PROTECT FAILED', '#ffe073', 'rgba(26, 12, 4, 0.90)', 0.22);

          if (pt >= 1) beginHitstop(st, now, false, 0.60, 0.46);
        } else if (st.seqMode === 'rollout_pan') {
          const se = now - st.seqStart;
          const pt = Math.min(1, se / 260);
          const ease = pt * pt;
          drawField(1.16, -ease * w * 0.22, 0);
          drawHands(-ease * w * 0.14, h * 0.03, 4, -0.06);

          const pw = w * (0.64 + ease * 0.30);
          const ph = pw * (linemanPunch.height / linemanPunch.width);
          const px = w * (1.16 - ease * 0.58) - pw * 0.46;
          ctx.drawImage(linemanPunch, px, h * 0.55 - ph * 0.48, pw, ph);
          drawArcadeBanner(ctx, w, h, 'SURPRISE.', undefined, '#ff683b', 'rgba(22, 8, 3, 0.9)', 0.22);

          if (pt >= 1) beginHitstop(st, now, false, 0.48, 0.48);
        } else if (st.seqMode === 'punch_windup') {
          const se = now - st.seqStart;
          const pt = Math.min(1, se / 170);
          const ease = pt * pt;
          drawField(1.14 + ease * 0.06, 0, 0);
          drawHands(0, h * 0.05, 5, -0.03);

          const pw = w * (0.58 + ease * 0.36);
          const ph = pw * (linemanPunch.height / linemanPunch.width);
          const uppercutY = p.audible === 'PUMP_FAKE' ? (1 - ease) * h * 0.24 : 0;
          ctx.drawImage(linemanPunch, w * 0.64 - pw * 0.52, h * 0.56 - ph * 0.48 + uppercutY, pw, ph);
          drawThrowArcMeter(ctx, w, h, st.frozenCharge, 'POCKET COLLAPSED!');

          if (pt >= 1) beginHitstop(st, now, false, 0.40, 0.48);
        } else if (st.seqMode === 'hitstop') {
          const se = now - st.seqStart;
          const isTeammate = p.audible === 'MAX_PROTECT' && st.lastPlayedKind === 'choke';
          drawField(1.20, 0, 0);
          drawHands(-w * 0.04, h * 0.08, 0, -0.08);
          if (isTeammate) {
            const tw = w * 0.98;
            const th = tw * (linemanTeammate.height / linemanTeammate.width);
            ctx.drawImage(linemanTeammate, w * 0.52 - tw / 2, h * 0.56 - th / 2, tw, th);
          } else {
            const pw = w * 0.98;
            const ph = pw * (linemanPunch.height / linemanPunch.width);
            ctx.drawImage(linemanPunch, w * 0.64 - pw * 0.52, h * 0.56 - ph * 0.48, pw, ph);
          }
          drawComicBurst(ctx, w * st.hitstopBurstX, h * st.hitstopBurstY, w * 0.34, w * 0.13, '#fff5d1', '#220b03');

          if (se >= 70) {
            st.seqMode = 'post_impact';
            st.seqStart = now;
            st.shakeAmp = 18;
          }
        } else if (st.seqMode === 'post_impact') {
          const se = now - st.seqStart;
          const isTeammate = p.audible === 'MAX_PROTECT' && st.lastPlayedKind === 'choke';
          const isSlant = p.audible === 'QUICK_SLANT' && st.lastPlayedKind === 'choke';
          drawField(1.14, 0, 0);
          drawHands(0, h * 0.09, 0, 0.06);

          if (isTeammate) {
            const tw = w * 0.88;
            const th = tw * (linemanTeammate.height / linemanTeammate.width);
            ctx.drawImage(linemanTeammate, w * 0.50 - tw / 2, h * 0.56 - th / 2, tw, th);
          } else {
            const pw = w * 0.88;
            const ph = pw * (linemanPunch.height / linemanPunch.width);
            ctx.drawImage(linemanPunch, w * 0.63 - pw * 0.52, h * 0.56 - ph * 0.48, pw, ph);
            if (isSlant) {
              ctx.save();
              ctx.translate(w * 0.34, h * 0.52);
              ctx.rotate(-0.35);
              ctx.beginPath();
              ctx.ellipse(0, 0, w * 0.08, h * 0.052, 0, 0, Math.PI * 2);
              ctx.fillStyle = '#8f3f1b';
              ctx.fill();
              ctx.lineWidth = 3;
              ctx.strokeStyle = '#180a03';
              ctx.stroke();
              ctx.restore();
            }
          }

          drawThrowArcMeter(
            ctx,
            w,
            h,
            st.frozenCharge,
            st.lastPlayedKind === 'early' ? 'TOO EARLY!' : 'JUST SHORT!'
          );

          if (se >= 480 && !st.resultFired) {
            st.resultFired = true;
            st.pendingPayoutBanner = true;
            p.onPlayResult({
              kind: st.lastPlayedKind,
              chargePct: Math.round(st.frozenCharge),
              releaseGapSec: st.lastReleaseGap,
              audible: p.audible,
            });
          }

          if (st.pendingPayoutBanner) {
            drawArcadeBanner(
              ctx,
              w,
              h,
              'PAYOUT: $0.00',
              st.lastPlayedKind === 'early'
                ? 'START/SIT ACCURACY: 86.0%'
                : AUDIBLE_MAP[p.audible].crtPunchline,
              '#ffdf66',
              'rgba(22, 8, 3, 0.90)',
              0.62
            );
          }
        }
      } else if (p.phase === 'KNOCKOUT_RESULT') {
        if (st.lastPlayedKind === 'btc') {
          drawField(1.12, 0, 0);
          ctx.fillStyle = 'rgba(7, 28, 12, 0.62)';
          ctx.fillRect(0, 0, w, h);
          const ew = w * 0.90;
          const eh = ew * (edCctvTackle.height / edCctvTackle.width);
          ctx.drawImage(edCctvTackle, (w - ew) / 2, h * 0.34 - eh / 2, ew, eh);
          drawArcadeBanner(
            ctx,
            w,
            h,
            '0.002 BTC REJECTED',
            'PAYOUT: $0.00 | NO HQ FOUND',
            '#8aff9e',
            'rgba(4, 22, 8, 0.92)',
            0.62
          );
        } else {
          const isTeammate = p.audible === 'MAX_PROTECT' && st.lastPlayedKind === 'choke';
          drawField(1.12, 0, 0);
          drawHands(0, h * 0.10, 0, 0.06);
          if (isTeammate) {
            const tw = w * 0.86;
            const th = tw * (linemanTeammate.height / linemanTeammate.width);
            ctx.drawImage(linemanTeammate, w * 0.50 - tw / 2, h * 0.54 - th / 2, tw, th);
          } else {
            const pw = w * 0.86;
            const ph = pw * (linemanPunch.height / linemanPunch.width);
            ctx.drawImage(linemanPunch, w * 0.63 - pw * 0.52, h * 0.54 - ph * 0.48, pw, ph);
          }
          drawThrowArcMeter(
            ctx,
            w,
            h,
            st.frozenCharge || 93,
            st.lastPlayedKind === 'early' ? '86.0% ACCURACY' : 'MISSED 95% TD!'
          );
          drawArcadeBanner(
            ctx,
            w,
            h,
            'PAYOUT: $0.00',
            st.lastPlayedKind === 'early'
              ? 'UNDERTHROWN — TRY AGAIN!'
              : AUDIBLE_MAP[p.audible].crtPunchline,
            '#ffdf66',
            'rgba(20, 8, 3, 0.92)',
            0.62
          );
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleScreenPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase === 'ED_CUTSCENE') {
      e.preventDefault();
      onSkipCutscene();
    } else if (phase === 'IDLE_INSERT_BILL') {
      e.preventDefault();
      onCanvasInsertBill();
    } else if (phase === 'PRE_SNAP_READY') {
      e.preventDefault();
      onCanvasThrowDown();
    }
  };

  const handleScreenPointerUp = () => {
    if (phase === 'CHARGING_THROW') {
      onCanvasThrowUp();
    }
  };

  const showTopHud =
    phase !== 'ED_CUTSCENE' &&
    phase !== 'BTC_BREACH' &&
    phase !== 'CHARGING_THROW';

  return (
    <section className="crt-bay" aria-label="CRT quarterback action monitor">
      <PolaroidSticker onInspect={onInspectPolaroid} />

      <div className="crt-frame">
        <div className={`crt-screen ${isDegaussing ? 'crt-degauss' : ''}`}>
          <canvas
            ref={canvasRef}
            className="crt-canvas"
            onPointerDown={handleScreenPointerDown}
            onPointerUp={handleScreenPointerUp}
            onPointerCancel={handleScreenPointerUp}
          />

          {!assets && (
            <div className="crt-loading" role="status">
              WARMING UP 1988 CRT...
            </div>
          )}

          {showTopHud && (
            <div className="crt-top-hud" aria-hidden="true">
              <span>DRIVE #{Math.max(1, spinNumber)}</span>
              <span>•</span>
              <span>PLAYBOOK {triedAudibles.length}/5</span>
            </div>
          )}

          <CrackedGlassOverlay crack={crack} />
          <div className="crt-scanlines" aria-hidden="true" />
          <div ref={flashRef} className="crt-flash" aria-hidden="true" />

          {phase === 'ED_CUTSCENE' && (
            <button
              type="button"
              id="skip-cutscene-btn"
              className="crt-skip-btn"
              onClick={onSkipCutscene}
            >
              TAP TO SKIP
            </button>
          )}

          {showAudibleStrip && (
            <div className="audible-strip" role="group" aria-label="Pre-snap playbook audibles">
              <div className="audible-header">
                <span className="audible-title">PLAYBOOK AUDIBLE</span>
                <span className="audible-playbook-count">
                  TRIED {triedAudibles.length} / 5
                </span>
              </div>
              <div className="audible-grid">
                {AUDIBLES.map((item) => {
                  const tried = triedAudibles.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`audible-${item.id.toLowerCase()}`}
                      className={`audible-btn ${audible === item.id ? 'audible-btn--selected' : ''}`}
                      onClick={() => onSelectAudible(item.id)}
                      aria-pressed={audible === item.id}
                    >
                      <span className="audible-btn-main">
                        {item.shortLabel}
                        {tried && (
                          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="audible-btn-tag">{item.tacticTag}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  id="audible-snap-btn"
                  className="audible-snap-cta"
                  onClick={onConfirmSnap}
                >
                  <span>LOCK PLAY</span>
                  <span>({AUDIBLE_MAP[audible].shortLabel})</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'KNOCKOUT_RESULT' && (
            <div className="crt-post-actions">
              <button
                type="button"
                id="crt-read-receipt-btn"
                className="crt-action-btn crt-action-btn--paper"
                onClick={onOpenReceiptModal}
              >
                READ RECEIPT
              </button>
              <button
                type="button"
                id="crt-next-drive-btn"
                className="crt-action-btn crt-action-btn--next"
                onClick={onCanvasInsertBill}
              >
                NEXT DRIVE ($250)
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
