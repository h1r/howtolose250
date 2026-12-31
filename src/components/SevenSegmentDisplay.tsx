import React from 'react';

interface SevenSegmentDisplayProps {
  value: string;
  label: string;
  flash?: boolean;
}

// Segment order: [a, b, c, d, e, f, g]
const DIGIT_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
  '-': [0, 0, 0, 0, 0, 0, 1],
};

// Polygons inside a 28 x 44 cell
const SEG_POLYS: string[] = [
  '5,2 23,2 20,6 8,6',       // a (top)
  '24,4 26,20 22,20 21,7',   // b (top-right)
  '24,24 23,39 19,36 20,24', // c (bottom-right)
  '6,38 20,38 22,42 4,42',   // d (bottom)
  '2,24 6,24 5,36 1,39',     // e (bottom-left)
  '4,4 8,7 7,20 3,20',       // f (top-left)
  '4,22 7,19 21,19 24,22 21,25 7,25', // g (middle)
];

function renderGlyph(ch: string, x: number, key: number) {
  const ghostFill = '#2c0806';
  const litFill = '#ff3326';
  const glowFilter = 'url(#ledGlow)';

  if (ch === '.') {
    return (
      <g key={key} transform={`translate(${x} 0)`}>
        <circle cx="4" cy="39" r="3.1" fill={litFill} filter={glowFilter} />
      </g>
    );
  }

  if (ch === ',') {
    return (
      <g key={key} transform={`translate(${x} 0)`}>
        <polygon points="2,37 7,37 4,45 0,45" fill={litFill} filter={glowFilter} />
      </g>
    );
  }

  if (ch === '$') {
    return (
      <g key={key} transform={`translate(${x} 0)`}>
        {/* Ghost segments */}
        {SEG_POLYS.map((pts, i) => (
          <polygon key={`g-${i}`} points={pts} fill={ghostFill} opacity="0.45" />
        ))}
        {/* Crisp red LED dollar sign */}
        {[0, 2, 3, 5, 6].map((idx) => (
          <polygon key={`s-${idx}`} points={SEG_POLYS[idx]} fill={litFill} filter={glowFilter} />
        ))}
        <rect x="12.2" y="0" width="3.2" height="44" rx="1" fill={litFill} filter={glowFilter} />
      </g>
    );
  }

  const bits = DIGIT_MAP[ch] ?? [0, 0, 0, 0, 0, 0, 0];
  return (
    <g key={key} transform={`translate(${x} 0)`}>
      {SEG_POLYS.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill={bits[i] ? litFill : ghostFill}
          filter={bits[i] ? glowFilter : undefined}
          opacity={bits[i] ? 1 : 0.72}
        />
      ))}
    </g>
  );
}

export const SevenSegmentDisplay: React.FC<SevenSegmentDisplayProps> = ({
  value,
  label,
  flash = false,
}) => {
  let cursor = 2;
  const glyphs: Array<{ ch: string; x: number }> = [];
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    glyphs.push({ ch, x: cursor });
    if (ch === '.') cursor += 9;
    else if (ch === ',') cursor += 8;
    else cursor += 28;
  }
  const viewW = Math.max(120, cursor + 4);

  return (
    <div className="led-panel">
      <span className="led-label">{label}</span>
      <div
        className={`led-readout-wrap ${flash ? 'led-readout-wrap--flash' : ''}`}
        role="status"
        aria-live="polite"
        aria-label={`${label} ${value}`}
      >
        <svg
          className="led-svg"
          viewBox={`0 0 ${viewW} 46`}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <filter id="ledGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {glyphs.map((g, idx) => renderGlyph(g.ch, g.x, idx))}
        </svg>
      </div>
    </div>
  );
};
