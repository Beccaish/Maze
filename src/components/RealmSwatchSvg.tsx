import React from 'react';
import { RealmId } from '../types/maze';

export const RealmSwatchSvg: React.FC<{ realmId: RealmId; className?: string }> = ({
  realmId,
  className = 'w-full h-28',
}) => {
  if (realmId === 'doodle-dreamscape') {
    return (
      <svg viewBox="0 0 240 110" className={className} aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="#0B122E" />
        <rect x="6" y="6" width="228" height="98" rx="7" fill="none" stroke="#2DD4BF" strokeWidth="2.5" />
        <g fill="#C084FC" opacity="0.85">
          <circle cx="52" cy="44" r="14" />
          <circle cx="68" cy="40" r="16" />
          <circle cx="84" cy="46" r="12" />
        </g>
        <path
          d="M150 68 C136 56 138 38 150 48 C162 38 164 56 150 68 Z"
          fill="#60A5FA"
        />
        <path
          d="M196 34 L200 44 L210 48 L200 52 L196 62 L192 52 L182 48 L192 44 Z"
          fill="#5EEAD4"
        />
        <path
          d="M98 78 Q112 66 122 80 T140 82"
          fill="none"
          stroke="#A78BFA"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (realmId === 'starlight-orbit') {
    return (
      <svg viewBox="0 0 240 110" className={className} aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="#080F28" />
        <circle cx="44" cy="30" r="2" fill="#BAE6FD" />
        <circle cx="96" cy="22" r="1.5" fill="#F9A8D4" />
        <circle cx="198" cy="82" r="2" fill="#BAE6FD" />
        <circle cx="68" cy="64" r="14" fill="#F9A8D4" opacity="0.9" />
        <ellipse
          cx="68"
          cy="64"
          rx="28"
          ry="8"
          transform="rotate(-18 68 64)"
          fill="none"
          stroke="#7DD3FC"
          strokeWidth="2.2"
        />
        {/* Plush bunny silhouette */}
        <ellipse cx="164" cy="36" rx="6" ry="14" transform="rotate(-10 164 36)" fill="#FFF1F2" />
        <ellipse cx="180" cy="36" rx="6" ry="14" transform="rotate(10 180 36)" fill="#FFF1F2" />
        <ellipse cx="164" cy="36" rx="3" ry="9" transform="rotate(-10 164 36)" fill="#F9A8D4" />
        <ellipse cx="180" cy="36" rx="3" ry="9" transform="rotate(10 180 36)" fill="#F9A8D4" />
        <circle cx="172" cy="58" r="16" fill="#FFFFFF" />
        <circle cx="166" cy="56" r="2" fill="#0F172A" />
        <circle cx="178" cy="56" r="2" fill="#0F172A" />
      </svg>
    );
  }

  if (realmId === 'kaleidoscope-wing') {
    return (
      <svg viewBox="0 0 240 110" className={className} aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="#130E32" />
        <line x1="120" y1="8" x2="120" y2="102" stroke="#2DD4BF" strokeDasharray="3 3" strokeOpacity="0.45" />
        {/* Left & Right symmetric butterfly wings */}
        <path d="M116 54 C90 18 44 20 52 52 C58 70 92 66 116 58 Z" fill="#E879F9" opacity="0.85" />
        <path d="M124 54 C150 18 196 20 188 52 C182 70 148 66 124 58 Z" fill="#E879F9" opacity="0.85" />
        <path d="M116 60 C92 64 62 78 76 92 C92 100 108 82 116 64 Z" fill="#2DD4BF" opacity="0.85" />
        <path d="M124 60 C148 64 178 78 164 92 C148 100 132 82 124 64 Z" fill="#2DD4BF" opacity="0.85" />
        <polygon points="120,40 126,56 120,76 114,56" fill="#FB7185" />
      </svg>
    );
  }

  if (realmId === 'frosted-capsule') {
    return (
      <svg viewBox="0 0 240 110" className={className} aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="#0E1D38" />
        {/* Bear-ear capsule dome outline */}
        <circle cx="84" cy="24" r="14" fill="#1E3A6E" stroke="#93C5FD" strokeWidth="2" />
        <circle cx="156" cy="24" r="14" fill="#1E3A6E" stroke="#93C5FD" strokeWidth="2" />
        <rect x="66" y="24" width="108" height="72" rx="22" fill="#172F5A" stroke="#93C5FD" strokeWidth="2" />
        <rect x="66" y="64" width="108" height="18" fill="#60A5FA" opacity="0.85" />
        {/* Blue & white pearls */}
        <circle cx="94" cy="44" r="8" fill="#38BDF8" />
        <circle cx="112" cy="48" r="8" fill="#E0F2FE" />
        <circle cx="130" cy="43" r="8" fill="#818CF8" />
        <circle cx="146" cy="49" r="8" fill="#60A5FA" />
        <circle cx="104" cy="57" r="7" fill="#93C5FD" />
        <circle cx="124" cy="57" r="7" fill="#38BDF8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 110" className={className} aria-hidden="true">
      <rect width="240" height="110" rx="10" fill="#211030" />
      {/* Scalloped lilac/pink awning */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={i * 30}
          y="0"
          width="30"
          height="24"
          fill={i % 2 === 0 ? '#D8B4FE' : '#F472B6'}
        />
      ))}
      {/* Macaron */}
      <rect x="44" y="48" width="30" height="10" rx="5" fill="#5EEAD4" />
      <rect x="46" y="59" width="26" height="5" fill="#FFF1F2" />
      <rect x="44" y="65" width="30" height="10" rx="5" fill="#F472B6" />
      {/* Donut */}
      <circle cx="120" cy="62" r="16" fill="#FBBF24" />
      <circle cx="120" cy="60" r="13" fill="#38BDF8" />
      <circle cx="120" cy="62" r="5" fill="#211030" />
      {/* Brass Padlock */}
      <path d="M174 52 V44 A10 10 0 0 1 194 44 V52" fill="none" stroke="#E2E8F0" strokeWidth="3.5" />
      <rect x="168" y="52" width="32" height="26" rx="5" fill="#FBBF24" />
      <circle cx="184" cy="64" r="3.5" fill="#211030" />
    </svg>
  );
};
