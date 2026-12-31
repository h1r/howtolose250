import React, { useMemo } from 'react';
import { formatCents, formatCurrency } from '../data/gameContent';
import { AudioMuteScrew, RulesScrewButton } from './Screw';
import { SevenSegmentDisplay } from './SevenSegmentDisplay';

interface MarqueeHeaderProps {
  totalLosses: number;
  seventhPlaceCents: number;
  pennyFlash: boolean;
  celebrate: boolean;
  audioMuted: boolean;
  onToggleAudioMute: () => void;
  onOpenRules: () => void;
}

export const MarqueeHeader: React.FC<MarqueeHeaderProps> = ({
  totalLosses,
  seventhPlaceCents,
  pennyFlash,
  celebrate,
  audioMuted,
  onToggleAudioMute,
  onOpenRules,
}) => {
  const bulbs = useMemo(() => {
    const items: Array<{ left: string; top: string; i: number }> = [];
    let idx = 0;
    for (let k = 0; k < 10; k++) {
      items.push({ left: `${(k / 9) * 94 + 3}%`, top: '4%', i: idx++ });
    }
    for (let k = 1; k <= 2; k++) {
      items.push({ left: '98%', top: `${(k / 3) * 92 + 4}%`, i: idx++ });
    }
    for (let k = 9; k >= 0; k--) {
      items.push({ left: `${(k / 9) * 94 + 3}%`, top: '96%', i: idx++ });
    }
    for (let k = 2; k >= 1; k--) {
      items.push({ left: '2%', top: `${(k / 3) * 92 + 4}%`, i: idx++ });
    }
    return items;
  }, []);

  return (
    <header className={`marquee ${celebrate ? 'marquee--celebrate' : ''}`}>
      <h1 className="sr-only">Pocket Collapse 250</h1>
      <div className="bulb-ring" aria-hidden="true">
        {bulbs.map((b) => (
          <span
            key={b.i}
            className="marquee-bulb marquee-bulb--chase"
            style={{ left: b.left, top: b.top, '--i': b.i % 6 } as React.CSSProperties}
          />
        ))}
      </div>

      <RulesScrewButton onClick={onOpenRules} />
      <AudioMuteScrew muted={audioMuted} onToggle={onToggleAudioMute} />

      <div className="led-console">
        <SevenSegmentDisplay
          label="TOTAL LOSSES:"
          value={totalLosses === 0 ? '$0' : formatCurrency(totalLosses)}
        />
        <SevenSegmentDisplay
          label="7TH PLACE:"
          value={formatCents(seventhPlaceCents)}
          flash={pennyFlash}
        />
      </div>
    </header>
  );
};
