import React from 'react';
import type { ReceiptData } from '../types/game';
import { Screw, ZoomIcon } from './Screw';

interface ThermalReceiptProps {
  receipt: ReceiptData | null;
  visible: boolean;
  torn: boolean;
  onOpenModal: () => void;
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({
  receipt,
  visible,
  torn,
  onOpenModal,
}) => {
  return (
    <div className="receipt-col">
      <Screw className="screw-tl" angle={-22} />
      <Screw className="screw-tr" angle={48} />
      <div className="receipt-slot" aria-hidden="true" />

      <div className="receipt-stub-wrap">
        {receipt && (
          <button
            type="button"
            id="thermal-receipt-btn"
            className={[
              'receipt-stub',
              visible ? 'receipt-stub--open receipt-stub--pulse' : '',
              torn ? 'receipt-stub--torn' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onOpenModal}
            aria-label="Open enlarged thermal game receipt"
          >
            <span className="receipt-stub-title">
              {receipt.isBtcEasterEgg ? 'BTC REJECTED' : `PAYOUT ${receipt.payoutLine}`}
            </span>
            <span className="receipt-stub-sub">{receipt.throwChargeLine}</span>
            <span className="receipt-stub-cta">
              <ZoomIcon size={8} />
              TAP TO READ
            </span>
          </button>
        )}
      </div>

      {!receipt && <span className="receipt-idle-label">RECEIPT</span>}
    </div>
  );
};
