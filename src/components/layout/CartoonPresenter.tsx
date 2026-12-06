import React from 'react';
import type { AppLanguage, OrganizationType } from '../../types';
import type { ModuleShowcaseCategory } from '../../data/moduleVideoCatalog';
import {
  computeCartoonAnimationFrame,
  getCartoonMascotProfile,
  getCartoonSpeechText,
} from '../../lib/cartoonPresenterData';

interface CartoonPresenterProps {
  organizationType: OrganizationType;
  moduleId: ModuleShowcaseCategory;
  sceneIndex: number;
  sceneCount: number;
  elapsedSec: number;
  isPlaying: boolean;
  prefersReducedMotion?: boolean;
  accentHex: string;
  lang: AppLanguage;
  compact?: boolean;
}

export const CartoonPresenter: React.FC<CartoonPresenterProps> = ({
  organizationType,
  moduleId,
  sceneIndex,
  sceneCount,
  elapsedSec,
  isPlaying,
  prefersReducedMotion = false,
  accentHex,
  lang,
  compact = false,
}) => {
  const mascot = getCartoonMascotProfile(organizationType);
  const speechLine = getCartoonSpeechText(organizationType, moduleId, sceneIndex, lang);
  const anim = computeCartoonAnimationFrame({
    elapsedSec,
    sceneIndex,
    sceneCount,
    isPlaying,
    reducedMotion: prefersReducedMotion,
  });

  const mouthRy = 2.2 + anim.mouthOpenRatio * 5.2;

  return (
    <div
      className={`flex items-center min-w-0 ${
        compact ? 'flex-row gap-2.5' : 'flex-row sm:items-end gap-3'
      }`}
    >
      {/* Animated Vector Cartoon Character */}
      <div
        className={`relative shrink-0 flex items-center justify-center rounded-xl border border-slate-700/70 bg-[#101a30] overflow-hidden ${
          compact ? 'w-[70px] h-[74px]' : 'w-[106px] h-[116px] rounded-2xl'
        }`}
        aria-hidden="true"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${accentHex}, transparent 72%)`,
          }}
        />
        <svg
          viewBox="0 0 128 140"
          className="relative w-full h-full"
          role="img"
          aria-label={lang === 'th' ? mascot.nameTh : mascot.nameEn}
        >
          <g transform={`translate(64, ${94 + anim.bobY})`}>
            {/* Torso / Outfit */}
            <path
              d="M -36 10 Q -36 -6 -20 -6 L 20 -6 Q 36 -6 36 10 L 38 48 L -38 48 Z"
              fill={mascot.outfitPrimaryHex}
            />

            {/* Collar detail */}
            <polygon points="-14,-6 14,-6 0,18" fill={mascot.outfitSecondaryHex} />

            {mascot.collarStyle === 'tie' && (
              <polygon
                points="-3.5,2 3.5,2 5,26 0,32 -5,26"
                fill={mascot.accentHex}
              />
            )}
            {mascot.collarStyle === 'blazer' && (
              <g>
                <polygon points="-16,-6 -6,-6 -4,18 -20,10" fill="#0f172a" opacity="0.28" />
                <polygon points="16,-6 6,-6 4,18 20,10" fill="#0f172a" opacity="0.28" />
                <rect x="11" y="16" width="15" height="9" rx="2.5" fill="#ffffff" />
                <rect x="13" y="18.5" width="9" height="2.5" rx="1" fill={mascot.accentHex} />
              </g>
            )}
            {mascot.collarStyle === 'uniform' && (
              <g>
                <rect x="-32" y="-5" width="13" height="5" rx="2" fill={mascot.outfitSecondaryHex} />
                <rect x="19" y="-5" width="13" height="5" rx="2" fill={mascot.outfitSecondaryHex} />
                <rect x="12" y="16" width="14" height="9" rx="2" fill="#fef3c7" />
              </g>
            )}
            {mascot.collarStyle === 'polo' && (
              <rect x="10" y="15" width="15" height="10" rx="3" fill={mascot.outfitSecondaryHex} />
            )}

            {/* Left Arm */}
            <g transform="translate(-35, 8) rotate(10)">
              <rect x="-8" y="-2" width="15" height="30" rx="7.5" fill={mascot.outfitPrimaryHex} />
              <circle cx="-0.5" cy="30" r="7" fill={mascot.skinHex} />
            </g>

            {/* Right Animated Pointing Arm + Baton */}
            <g transform={`translate(34, 6) rotate(${anim.armWaveDeg})`}>
              <rect x="-6" y="-4" width="15" height="32" rx="7.5" fill={mascot.outfitPrimaryHex} />
              <circle cx="1.5" cy="30" r="7.5" fill={mascot.skinHex} />
              <line
                x1="4"
                y1="28"
                x2="21"
                y2="16"
                stroke="#fbbf24"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="22.5" cy="15" r="3.6" fill="#fef08a" />
            </g>

            {/* Neck */}
            <rect x="-9" y="-17" width="18" height="15" rx="5" fill={mascot.skinHex} />

            {/* Head Group */}
            <g transform={`translate(0, -40) rotate(${anim.headTiltDeg})`}>
              {/* Ears */}
              <circle cx="-27" cy="2" r="6.2" fill={mascot.skinHex} />
              <circle cx="27" cy="2" r="6.2" fill={mascot.skinHex} />

              {/* Hair Back */}
              <path
                d="M -30 0 C -32 -30, 32 -30, 30 0 Z"
                fill={mascot.hairHex}
              />

              {/* Face */}
              <rect x="-26" y="-25" width="52" height="53" rx="24" fill={mascot.skinHex} />

              {/* Hair Bangs */}
              <path
                d="M -27 -8 Q -15 -31 0 -28 Q 18 -31 27 -8 Q 14 -18 2 -13 Q -12 -18 -27 -8 Z"
                fill={mascot.hairHex}
              />

              {/* Headset Mic for Training Coach */}
              {mascot.collarStyle === 'polo' && (
                <g>
                  <path
                    d="M -27 -2 C -30 -24, 30 -24, 27 -2"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="3"
                  />
                  <circle cx="-27" cy="1" r="4.5" fill="#1e293b" />
                  <path
                    d="M -26 4 Q -18 14 -8 13"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Cheeks */}
              <ellipse cx="-14" cy="7" rx="5" ry="2.8" fill="#f472b6" opacity="0.34" />
              <ellipse cx="14" cy="7" rx="5" ry="2.8" fill="#f472b6" opacity="0.34" />

              {/* Eyes */}
              {anim.isBlinking ? (
                <g stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round">
                  <line x1="-15" y1="-2" x2="-7" y2="-2" />
                  <line x1="7" y1="-2" x2="15" y2="-2" />
                </g>
              ) : (
                <g>
                  <circle cx="-11" cy="-2" r="3.8" fill="#1e293b" />
                  <circle cx="11" cy="-2" r="3.8" fill="#1e293b" />
                  <circle cx="-9.8" cy="-3.3" r="1.3" fill="#ffffff" />
                  <circle cx="12.2" cy="-3.3" r="1.3" fill="#ffffff" />
                </g>
              )}

              {/* Talking Mouth */}
              <ellipse cx="0" cy="12" rx="6.5" ry={mouthRy} fill="#991b1b" />
              <ellipse
                cx="0"
                cy={12 + mouthRy * 0.36}
                rx="3.8"
                ry={mouthRy * 0.4}
                fill="#fca5a5"
              />

              {/* Celebration Sparkles on Final Scene */}
              {anim.isCelebrating && (
                <g fill="#fde047">
                  <circle cx="-36" cy="-22" r="3" />
                  <circle cx="37" cy="-18" r="2.6" />
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* Comic Speech Bubble */}
      <div
        className={`relative flex-1 min-w-0 rounded-xl border-2 bg-white text-slate-900 shadow-sm ${
          compact ? 'px-3 py-1.5' : 'rounded-2xl px-3.5 py-2.5'
        }`}
        style={{ borderColor: accentHex }}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wide"
          style={{ color: accentHex }}
        >
          <span className="truncate">{lang === 'th' ? mascot.nameTh : mascot.nameEn}</span>
          <span className="text-[9.5px] font-semibold text-slate-500 truncate">
            {lang === 'th' ? mascot.roleTh : mascot.roleEn}
          </span>
        </div>
        <p className={`mt-0.5 font-bold text-slate-900 leading-snug ${compact ? 'text-[11.5px] line-clamp-2' : 'text-[13px] line-clamp-3'}`}>
          “{speechLine}”
        </p>
      </div>
    </div>
  );
};
