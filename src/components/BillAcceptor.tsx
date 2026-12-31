import React, { useRef, useState } from 'react';
import { ASSET_URLS } from '../utils/assetLoader';
import { ZoomIcon } from './Screw';

interface BillAcceptorProps {
  billReady: boolean;
  feeding: boolean;
  spotlight: boolean;
  onInsertBill: () => void;
  onInspectBill: () => void;
}

export const BillAcceptor: React.FC<BillAcceptorProps> = ({
  billReady,
  feeding,
  spotlight,
  onInsertBill,
  onInspectBill,
}) => {
  const dragStartY = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!billReady || feeding) return;
    dragStartY.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null || !billReady || feeding) return;
    const dy = Math.min(0, Math.max(-72, e.clientY - dragStartY.current));
    setDragOffsetY(dy);
    if (dy <= -34) {
      dragStartY.current = null;
      setDragOffsetY(0);
      onInsertBill();
    }
  };

  const handlePointerEnd = () => {
    if (dragStartY.current === null) return;
    dragStartY.current = null;
    setDragOffsetY(0);
    if (billReady && !feeding) {
      onInsertBill();
    }
  };

  return (
    <div className={`acceptor-col ${spotlight ? 'spotlight-emerald' : ''}`}>
      <div className="acceptor-header-row">
        <span className="acceptor-title">$250 BILL</span>
        <button
          type="button"
          id="inspect-bill-btn"
          className="look-chip"
          onClick={onInspectBill}
          aria-label="Inspect engraved $250 voucher up close"
        >
          <ZoomIcon size={8} />
          LOOK
        </button>
      </div>

      <div className="acceptor-mouth" aria-hidden="true">
        <span className="acceptor-led" style={{ '--d': 0 } as React.CSSProperties} />
        <span className="acceptor-led" style={{ '--d': 1 } as React.CSSProperties} />
        <span className="acceptor-led" style={{ '--d': 2 } as React.CSSProperties} />
        <span className="acceptor-led" style={{ '--d': 3 } as React.CSSProperties} />
      </div>

      <div className="bill-slot-area">
        {!billReady && !feeding ? (
          <span className="bill-in-play">IN PLAY</span>
        ) : (
          <button
            type="button"
            id="insert-bill-btn"
            className={[
              'bill-btn',
              billReady && !feeding ? 'bill-btn--idle' : '',
              feeding ? 'bill-btn--feeding' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={
              dragOffsetY !== 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined
            }
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={() => {
              dragStartY.current = null;
              setDragOffsetY(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (billReady && !feeding) onInsertBill();
              }
            }}
            disabled={!billReady || feeding}
            aria-label="Insert $250 casino bill (tap or drag up)"
          >
            <img
              src={ASSET_URLS.bill250}
              alt="Vintage $250 casino voucher featuring Hasan and Brian"
              className="bill-img"
              draggable={false}
            />
            {billReady && !feeding && (
              <span className="bill-cta-pill" aria-hidden="true">
                INSERT $250
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
