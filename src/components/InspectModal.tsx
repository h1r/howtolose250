import React, { useEffect } from 'react';
import type { EdMood, InspectTarget, ReceiptData } from '../types/game';
import { ASSET_URLS } from '../utils/assetLoader';

interface InspectModalProps {
  target: InspectTarget;
  receipt: ReceiptData | null;
  edMood: EdMood;
  edCaption: string;
  edFuryLevel: number;
  edEncounters: number;
  audiblesTriedCount: number;
  btcDiscovered: boolean;
  billReady: boolean;
  onClose: () => void;
  onTearReceipt: () => void;
  onInsertBill: () => void;
  onMuteEd: () => void;
}

export const InspectModal: React.FC<InspectModalProps> = ({
  target,
  receipt,
  edMood,
  edCaption,
  edFuryLevel,
  edEncounters,
  audiblesTriedCount,
  btcDiscovered,
  billReady,
  onClose,
  onTearReceipt,
  onInsertBill,
  onMuteEd,
}) => {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const edImg =
    edMood === 'furious'
      ? ASSET_URLS.edCctvFurious
      : edMood === 'chart'
        ? ASSET_URLS.edCctvChart
        : ASSET_URLS.edCctvRant;

  return (
    <div
      className="inspect-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="inspect-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={
          target === 'receipt'
            ? 'Enlarged thermal game receipt'
            : target === 'polaroid'
              ? 'Enlarged co-owners Polaroid photo'
              : target === 'bill'
                ? 'Enlarged 250 dollar casino voucher'
                : target === 'ed_cctv'
                  ? 'Enlarged Ed CCTV monitor'
                  : 'How to play house rules'
        }
      >
        {target === 'receipt' && receipt && (
          <>
            <div className="modal-receipt">
              <div className="modal-receipt-head">POCKET COLLAPSE 250</div>
              <div className="modal-receipt-row">
                <span>BUY-IN:</span>
                <span>{receipt.buyInLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>THROW CHARGE:</span>
                <span>{receipt.throwChargeLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>RELEASE GAP:</span>
                <span>{receipt.releaseGapLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>AUDIBLE:</span>
                <span>{receipt.audibleLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>PRE-SNAP ODDS:</span>
                <span>{receipt.oddsLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>START/SIT ACC:</span>
                <span>{receipt.accuracyLine}</span>
              </div>
              <div className="modal-receipt-row">
                <span>PAYOUT:</span>
                <span>{receipt.payoutLine}</span>
              </div>
              <div className="modal-receipt-sep" />
              <div className="modal-receipt-row">
                <span>7TH PLACE POT:</span>
                <span>{receipt.potLine}</span>
              </div>
              <div className="modal-receipt-status">STATUS: {receipt.statusLine}</div>
              <div className="modal-receipt-fine">
                NO REFUNDS • COMMISSION APPROVED
                <br />
                7TH PLACE ACCRUES $0.01 EVERY 15S
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                id="modal-tear-receipt-btn"
                className="modal-btn modal-btn--danger"
                onClick={() => {
                  onTearReceipt();
                  onClose();
                }}
              >
                TEAR RECEIPT
              </button>
              <button
                type="button"
                id="modal-close-btn"
                className="modal-btn modal-btn--close"
                onClick={onClose}
              >
                CLOSE
              </button>
            </div>
          </>
        )}

        {target === 'polaroid' && (
          <>
            <div className="modal-polaroid">
              <img
                src={ASSET_URLS.polaroidCoowners}
                alt="Hasan and Brian smiling optimistically with thumbs up"
                className="modal-polaroid-img"
              />
              <div className="modal-polaroid-title">BIRD BRAINED • 11-17</div>
              <div className="modal-polaroid-stats">
                CO-OWNERS: HASAN &amp; BRIAN
                <br />
                DRAFT GRADE: A+ • FINISH: 7TH ($75.04)
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                id="modal-close-btn"
                className="modal-btn modal-btn--close"
                onClick={onClose}
              >
                CLOSE
              </button>
            </div>
          </>
        )}

        {target === 'bill' && (
          <>
            <div className="modal-bill-card">
              <img
                src={ASSET_URLS.bill250}
                alt="Engraved $250 Atlantic City casino voucher featuring Hasan and Brian"
                className="modal-bill-img"
              />
              <div className="modal-bill-meta">
                ATLANTIC CITY, NEW JERSEY • SERIES 1988
                <br />
                SERIAL: AC19880250A • NON-REFUNDABLE
              </div>
            </div>
            <div className="modal-actions">
              {billReady && (
                <button
                  type="button"
                  id="modal-insert-bill-btn"
                  className="modal-btn modal-btn--go"
                  onClick={() => {
                    onClose();
                    onInsertBill();
                  }}
                >
                  INSERT $250 BILL
                </button>
              )}
              <button
                type="button"
                id="modal-close-btn"
                className="modal-btn modal-btn--close"
                onClick={onClose}
              >
                CLOSE
              </button>
            </div>
          </>
        )}

        {target === 'ed_cctv' && (
          <>
            <div className="modal-ed-card">
              <div className="modal-ed-head">
                <span>CAM-04 BAR • LIVE FEED</span>
                <span>{edMood === 'furious' ? 'MAX VOLUME' : 'ACTIVE'}</span>
              </div>
              <img
                src={edImg}
                alt="Enlarged green security camera view of Ed at the casino bar"
                className="modal-ed-img"
              />
              <div className="modal-ed-quote">{edCaption}</div>
              <div className="modal-ed-stats">
                <div className="modal-ed-stat">
                  <span>FURY LVL</span>
                  <strong>{edFuryLevel}</strong>
                </div>
                <div className="modal-ed-stat">
                  <span>CHARTS</span>
                  <strong>{Math.max(1, edEncounters)}</strong>
                </div>
                <div className="modal-ed-stat">
                  <span>BTC HQS</span>
                  <strong>0</strong>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                id="modal-mute-ed-btn"
                className="modal-btn modal-btn--danger"
                onClick={() => {
                  onClose();
                  onMuteEd();
                }}
              >
                TRY TO MUTE ED
              </button>
              <button
                type="button"
                id="modal-close-btn"
                className="modal-btn modal-btn--close"
                onClick={onClose}
              >
                CLOSE
              </button>
            </div>
          </>
        )}

        {target === 'rules' && (
          <>
            <div className="modal-rules-card">
              <div className="modal-rules-title">HOW TO PLAY</div>
              <ol className="modal-rules-list">
                <li className="modal-rules-item">
                  <span className="modal-rules-num">1</span>
                  <span>
                    <strong>FEED $250:</strong> Tap or drag the green bill up to spin the rigged
                    reels and unlock a wide-open #13 target.
                  </span>
                </li>
                <li className="modal-rules-item">
                  <span className="modal-rules-num">2</span>
                  <span>
                    <strong>CALL PLAY:</strong> Starting Drive #2, pick any of the 5 playbook
                    audibles right on the CRT screen.
                  </span>
                </li>
                <li className="modal-rules-item">
                  <span className="modal-rules-num">3</span>
                  <span>
                    <strong>HOLD TO THROW:</strong> Hold the big amber button to charge toward
                    the green <strong>95% TD!</strong> zone.
                  </span>
                </li>
              </ol>
              <div className="modal-rules-progress">
                <span>PLAYBOOK AUDIBLES TRIED: {audiblesTriedCount} / 5</span>
                <span>ED INTERRUPTIONS: {edEncounters}</span>
                <span>SECRET BTC SWITCH: {btcDiscovered ? 'DISCOVERED' : 'UNDISCOVERED'}</span>
                <span>TIP: TAP RECEIPT, ED CAM, POLAROID, OR $250 LOOK TO ZOOM.</span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                id="modal-close-btn"
                className="modal-btn modal-btn--close"
                onClick={onClose}
              >
                GOT IT
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
