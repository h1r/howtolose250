import React, { useEffect, useState } from 'react';
import type { EdMood } from '../types/game';
import { ASSET_URLS } from '../utils/assetLoader';
import { ZoomIcon } from './Screw';

interface EdCCTVProps {
  mood: EdMood;
  rattling: boolean;
  onInspect: () => void;
}

const MOOD_STATUS: Record<EdMood, string> = {
  rant: 'RANTING',
  chart: '2018 CHART',
  furious: 'FURIOUS!',
  breached: 'BREACHED',
};

export const EdCCTV: React.FC<EdCCTVProps> = ({ mood, rattling, onInspect }) => {
  const [seconds, setSeconds] = useState(14);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds((s) => (s + 1) % 60);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const imgSrc =
    mood === 'furious'
      ? ASSET_URLS.edCctvFurious
      : mood === 'chart'
        ? ASSET_URLS.edCctvChart
        : ASSET_URLS.edCctvRant;

  const padSec = seconds.toString().padStart(2, '0');

  return (
    <div className="cctv-wrap">
      <button
        type="button"
        id="ed-cctv-btn"
        className={`cctv-unit ${rattling ? 'cctv-unit--rattle' : ''}`}
        onClick={onInspect}
        aria-label="Inspect Ed CAM-04 security monitor"
      >
        <span className="duct-tape duct-tape--tl" aria-hidden="true" />
        <span className="duct-tape duct-tape--br" aria-hidden="true" />

        <div className="cctv-screen">
          {mood === 'breached' ? (
            <div className="cctv-static">SIGNAL LOST</div>
          ) : (
            <img src={imgSrc} alt="Ed on CAM-04 security monitor" className="cctv-img" />
          )}

          <div className="cctv-scan" aria-hidden="true" />

          <div className="cctv-hud-top" aria-hidden="true">
            <span className="cctv-rec">
              <span className="cctv-rec-dot" />
              CAM-04
            </span>
            <span>:{padSec}</span>
          </div>

          <div className="cctv-status-bar" aria-hidden="true">
            <span className="cctv-status-pill">{MOOD_STATUS[mood]}</span>
            <span className="cctv-zoom-pill">
              <ZoomIcon size={8} />
              ZOOM
            </span>
          </div>
        </div>
      </button>
    </div>
  );
};
