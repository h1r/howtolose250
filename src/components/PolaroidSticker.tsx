import React from 'react';
import { ASSET_URLS } from '../utils/assetLoader';
import { ZoomIcon } from './Screw';

interface PolaroidStickerProps {
  onInspect: () => void;
}

export const PolaroidSticker: React.FC<PolaroidStickerProps> = ({ onInspect }) => (
  <button
    type="button"
    id="polaroid-btn"
    className="polaroid"
    onClick={onInspect}
    aria-label="Inspect Bird Brained Polaroid photo of co-owners"
  >
    <span className="polaroid-tape" aria-hidden="true" />
    <div className="polaroid-img-wrap">
      <img
        src={ASSET_URLS.polaroidCoowners}
        alt="Hasan and Brian smiling optimistically at a retro sports bar"
        className="polaroid-img"
      />
      <span className="polaroid-zoom-dot" aria-hidden="true">
        <ZoomIcon size={9} />
      </span>
    </div>
    <span className="polaroid-caption">BIRD BRAINED • 11-17</span>
  </button>
);
