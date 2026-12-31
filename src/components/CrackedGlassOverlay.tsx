import React, { useMemo } from 'react';
import type { ImpactCrack } from '../types/game';

interface CrackedGlassOverlayProps {
  crack: ImpactCrack | null;
}

export const CrackedGlassOverlay: React.FC<CrackedGlassOverlayProps> = ({ crack }) => {
  const paths = useMemo(() => {
    if (!crack) return [];
    const cx = (crack.xPct / 100) * 400;
    const cy = (crack.yPct / 100) * 300;
    const rays = 14;
    const seed = crack.id * 97 + 13;
    const rand = (n: number) => {
      const x = Math.sin(seed + n * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    };

    const result: Array<{ d: string; width: number; opacity: number }> = [];
    const rings: Array<Array<{ x: number; y: number }>> = [[], [], []];

    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2 + (rand(i * 3) - 0.5) * 0.28;
      const len = 110 + rand(i * 7 + 1) * 195;
      let d = `M ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      let px = cx;
      let py = cy;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const dist = (len * s) / steps;
        const jitter = (rand(i * 19 + s * 5) - 0.5) * 0.24;
        px = cx + Math.cos(angle + jitter) * dist;
        py = cy + Math.sin(angle + jitter) * dist;
        d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
        if (s <= 3) {
          rings[s - 1].push({ x: px, y: py });
        }
      }
      result.push({ d, width: i % 3 === 0 ? 2.1 : 1.15, opacity: i % 3 === 0 ? 0.92 : 0.72 });

      // Side branch crack
      if (i % 2 === 0 && rings[1][rings[1].length - 1]) {
        const base = rings[1][rings[1].length - 1];
        const bAng = angle + (rand(i + 41) > 0.5 ? 0.52 : -0.52);
        const bLen = 28 + rand(i + 53) * 48;
        result.push({
          d: `M ${base.x.toFixed(1)} ${base.y.toFixed(1)} L ${(base.x + Math.cos(bAng) * bLen).toFixed(1)} ${(base.y + Math.sin(bAng) * bLen).toFixed(1)}`,
          width: 0.9,
          opacity: 0.58,
        });
      }
    }

    // Concentric spiderweb arcs
    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.length; i++) {
        if (rand(ri * 31 + i * 7) > 0.35) {
          const a = ring[i];
          const b = ring[(i + 1) % ring.length];
          if (a && b) {
            result.push({
              d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
              width: ri === 0 ? 1.5 : 0.85,
              opacity: ri === 0 ? 0.85 : 0.45,
            });
          }
        }
      }
    });

    return result;
  }, [crack]);

  if (!crack) return null;

  const strokeMain = crack.isGreenTint ? '#d4ffdc' : '#f6f8fa';
  const cx = (crack.xPct / 100) * 400;
  const cy = (crack.yPct / 100) * 300;

  return (
    <svg
      className="cracked-glass"
      viewBox="0 0 400 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {/* Subtle dark backing lines for realistic glass refraction depth */}
      {paths.map((p, idx) => (
        <path
          key={`sh-${idx}`}
          d={p.d}
          stroke="#050806"
          strokeWidth={p.width + 1.2}
          strokeOpacity={p.opacity * 0.52}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      {paths.map((p, idx) => (
        <path
          key={`ln-${idx}`}
          d={p.d}
          stroke={strokeMain}
          strokeWidth={p.width}
          strokeOpacity={p.opacity}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      {/* Pulverized impact core */}
      <circle cx={cx} cy={cy} r="9" fill={strokeMain} opacity="0.28" />
      <circle cx={cx} cy={cy} r="4.2" fill="#ffffff" opacity="0.72" />
    </svg>
  );
};
