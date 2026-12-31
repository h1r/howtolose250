import React, { useRef } from 'react';

interface ArcadeButtonsProps {
  throwReady: boolean;
  throwSpotlight: boolean;
  throwPressed: boolean;
  onThrowDown: () => void;
  onThrowUp: () => void;
  onMuteEd: () => void;
  mutePressed: boolean;
  btcDisabled: boolean;
  onPressBtc: () => void;
}

export const ArcadeButtons: React.FC<ArcadeButtonsProps> = ({
  throwReady,
  throwSpotlight,
  throwPressed,
  onThrowDown,
  onThrowUp,
  onMuteEd,
  mutePressed,
  btcDisabled,
  onPressBtc,
}) => {
  const activePointerRef = useRef<number | null>(null);

  const handleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    activePointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unsupported
    }
    onThrowDown();
  };

  const handleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== null && activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    onThrowUp();
  };

  return (
    <div className="deck-row-bottom">
      <button
        type="button"
        id="hold-to-throw-btn"
        className={[
          'big-throw-btn',
          throwSpotlight ? 'spotlight-amber' : '',
          !throwReady ? 'big-throw-btn--dimmed' : '',
          throwPressed ? 'big-throw-btn--pressed' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onPointerDown={handleDown}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onLostPointerCapture={() => {
          if (activePointerRef.current !== null) {
            activePointerRef.current = null;
            onThrowUp();
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hold to throw football"
      >
        <span>HOLD TO THROW</span>
        <span className="big-throw-btn-sub">
          {throwReady ? 'AIM FOR 95% TD!' : 'INSERT $250 FIRST'}
        </span>
      </button>

      <button
        type="button"
        id="mute-ed-btn"
        className={`big-mute-btn ${mutePressed ? 'big-mute-btn--pressed' : ''}`}
        onClick={onMuteEd}
        aria-label="Mute Ed button"
      >
        <span>MUTE</span>
        <span>ED</span>
      </button>

      <button
        type="button"
        id="pay-btc-btn"
        className="hazard-btc-btn"
        onClick={onPressBtc}
        disabled={btcDisabled}
        aria-label="Pay 0.002 BTC toggle button"
      >
        <span className="hazard-btc-plate">
          <span className="hazard-btc-top">
            <span className="btc-led" aria-hidden="true" />
            0.002 BTC
          </span>
          <span className="hazard-btc-sub">PAY CRYPTO?</span>
        </span>
      </button>
    </div>
  );
};
