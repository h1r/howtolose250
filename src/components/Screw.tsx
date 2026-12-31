import React from 'react';

interface ScrewProps {
  className?: string;
  angle?: number;
}

export const Screw: React.FC<ScrewProps> = ({ className = '', angle = 24 }) => (
  <svg className={`screw ${className}`} viewBox="0 0 20 20" aria-hidden="true">
    <defs>
      <radialGradient id="brassScrewGrad" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#f2d68a" />
        <stop offset="48%" stopColor="#9f7b32" />
        <stop offset="100%" stopColor="#3a280b" />
      </radialGradient>
    </defs>
    <circle cx="10" cy="10" r="8.8" fill="#1e1406" />
    <circle cx="10" cy="10" r="7.4" fill="url(#brassScrewGrad)" stroke="#2b1b07" strokeWidth="0.9" />
    <g transform={`rotate(${angle} 10 10)`}>
      <rect x="3.4" y="8.6" width="13.2" height="2.8" rx="0.9" fill="#231607" />
      <line x1="4" y1="8.9" x2="16" y2="8.9" stroke="#f7e2a8" strokeOpacity="0.35" strokeWidth="0.6" />
    </g>
  </svg>
);

export const ZoomIcon: React.FC<{ size?: number }> = ({ size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="2" />
    <line x1="10.5" y1="10.5" x2="14.2" y2="14.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

interface AudioMuteScrewProps {
  muted: boolean;
  onToggle: () => void;
}

export const AudioMuteScrew: React.FC<AudioMuteScrewProps> = ({ muted, onToggle }) => (
  <button
    type="button"
    id="real-audio-mute-screw"
    className={`corner-screw-btn corner-screw-btn--right ${muted ? 'audio-mute-screw--muted' : ''}`}
    onClick={onToggle}
    aria-pressed={muted}
    aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
    title={muted ? 'Audio muted (click screw to unmute)' : 'Real audio switch (distinct from MUTE ED)'}
  >
    <svg className="audio-mute-screw-svg" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <radialGradient id="muteScrewGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={muted ? '#d48d72' : '#f7dc92'} />
          <stop offset="55%" stopColor={muted ? '#7a3f28' : '#a88132'} />
          <stop offset="100%" stopColor="#2c1d07" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill="#181005" stroke="rgba(255,220,145,0.22)" strokeWidth="0.8" />
      <circle cx="12" cy="12" r="8.6" fill="url(#muteScrewGrad)" />
      <rect x="4.5" y="10.6" width="15" height="2.8" rx="0.8" fill="#1c1104" />
      {muted && <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" stroke="#ff5248" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
    <span className="corner-screw-tag" aria-hidden="true">
      {muted ? 'OFF' : 'SND'}
    </span>
  </button>
);

export const RulesScrewButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    id="rules-screw-btn"
    className="corner-screw-btn corner-screw-btn--left"
    onClick={onClick}
    aria-label="Open How to Play house rules"
    title="House rules and playbook progress"
  >
    <svg className="audio-mute-screw-svg" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.2" fill="#181005" stroke="rgba(255,220,145,0.3)" strokeWidth="0.9" />
      <circle cx="12" cy="12" r="8.6" fill="#b8903e" />
      <text
        x="12"
        y="16.2"
        textAnchor="middle"
        fontFamily="sans-serif"
        fontSize="13"
        fontWeight="900"
        fill="#1e1103"
      >
        ?
      </text>
    </svg>
    <span className="corner-screw-tag" aria-hidden="true">
      HELP
    </span>
  </button>
);
