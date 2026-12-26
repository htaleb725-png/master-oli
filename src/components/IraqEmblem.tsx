import React, { useState } from 'react';
import { IRAQ_EMBLEM_SRC } from '../config';

interface IraqEmblemProps {
  className?: string;
}

/**
 * شعار جمهورية العراق (النسر الذهبي بدرع العلم العراقي).
 * يدعم الاستبدال التلقائي بصورة خارجية عند تعبئة IRAQ_EMBLEM_SRC في ملف الإعدادات.
 */
export const IraqEmblem: React.FC<IraqEmblemProps> = ({ className = 'h-16 w-14' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (IRAQ_EMBLEM_SRC && !imgFailed) {
    return (
      <img
        src={IRAQ_EMBLEM_SRC}
        alt="شعار جمهورية العراق"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 100 120"
      role="img"
      aria-label="شعار جمهورية العراق"
      className={className}
    >
      <defs>
        <linearGradient id="iqGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2D97F" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A9821E" />
        </linearGradient>
        <clipPath id="iqShieldClip">
          <path d="M36 42 H64 V70 C64 81 50 87 50 87 C50 87 36 81 36 70 Z" />
        </clipPath>
      </defs>

      {/* Eagle Wings - Left */}
      <g fill="url(#iqGold)">
        <path d="M36 40 C26 30 14 26 6 24 C8 32 14 38 22 42 C14 42 8 40 6 38 C10 46 16 50 26 52 C18 52 12 51 9 49 C14 56 21 59 31 60 C23 61 17 61 14 60 C20 67 27 69 36 69 Z" />
        {/* Eagle Wings - Right */}
        <path d="M64 40 C74 30 86 26 94 24 C92 32 86 38 78 42 C86 42 92 40 94 38 C90 46 84 50 74 52 C82 52 88 51 91 49 C86 56 79 59 69 60 C77 61 83 61 86 60 C80 67 73 69 64 69 Z" />
      </g>

      {/* Neck & Head */}
      <path
        d="M44 38 C43 29 44 20 48 14 C51 10 58 10 61 13 C63 15 62 17 59 17 C57 17 56 18 56 21 C56 27 57 32 56 38 Z"
        fill="url(#iqGold)"
      />
      {/* Beak */}
      <path d="M60 12 L67 14.5 L61 17 Z" fill="#E8C95A" />
      {/* Crown crest */}
      <circle cx="51" cy="11" r="1.4" fill="#F6E39A" />

      {/* Tail feathers */}
      <path
        d="M41 82 L33 102 L40 98 L45 106 L50 96 L55 106 L60 98 L67 102 L59 82 Z"
        fill="url(#iqGold)"
      />

      {/* Claws & Banner Scroll */}
      <path
        d="M34 86 L40 81 M66 86 L60 81"
        stroke="url(#iqGold)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="26" y="104" width="48" height="10" rx="2" fill="url(#iqGold)" />
      <text
        x="50"
        y="111.5"
        textAnchor="middle"
        fontSize="6.2"
        fontWeight="700"
        fill="#0B2239"
        fontFamily="Cairo, sans-serif"
      >
        جمهورية العراق
      </text>

      {/* Tricolor Shield of Iraq */}
      <path
        d="M35 41 H65 V70.5 C65 82 50 88.5 50 88.5 C50 88.5 35 82 35 70.5 Z"
        fill="#0B2239"
        stroke="url(#iqGold)"
        strokeWidth="2.2"
      />
      <g clipPath="url(#iqShieldClip)">
        <rect x="35" y="41" width="30" height="15.5" fill="#CE1126" />
        <rect x="35" y="56.5" width="30" height="15.5" fill="#FFFFFF" />
        <rect x="35" y="72" width="30" height="17" fill="#111111" />
        <text
          x="50"
          y="67"
          textAnchor="middle"
          fontSize="6.2"
          fontWeight="700"
          fill="#007A3D"
          fontFamily="Cairo, sans-serif"
        >
          الله أكبر
        </text>
      </g>
    </svg>
  );
};
