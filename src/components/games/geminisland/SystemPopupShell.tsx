import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { farmAudio } from '../../../lib/farmAudioEngine';

export interface SystemPopupShellProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  topBar?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  borderGlowClass?: string;
  accentTopGradient?: string;
  zIndexClass?: string;
  ariaLabel?: string;
  bodyClassName?: string;
  closeOnBackdrop?: boolean;
  playOpenSfx?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
}

export const SystemPopupShell: React.FC<SystemPopupShellProps> = ({
  eyebrow = 'หน้าต่างระบบ · LifeTown 3D',
  title,
  subtitle,
  icon,
  headerRight,
  topBar,
  footer,
  maxWidthClass = 'max-w-xl',
  borderGlowClass = 'border-cyan-300/40',
  accentTopGradient = 'from-cyan-300/85 via-sky-200/90 to-amber-300/85',
  zIndexClass = 'z-50',
  ariaLabel,
  bodyClassName = 'p-3.5 sm:p-5 space-y-3.5',
  closeOnBackdrop = true,
  playOpenSfx = true,
  onClose,
  children,
}) => {
  useEffect(() => {
    if (playOpenSfx) {
      farmAudio.playSfx('systemDing');
    }
  }, [playOpenSfx]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || title}
      className={`fixed inset-0 ${zIndexClass} bg-slate-950/32 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4`}
      onClick={closeOnBackdrop && onClose ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`lifetown-system-surface relative w-full ${maxWidthClass} max-h-[92%] flex flex-col rounded-3xl bg-slate-950/58 backdrop-blur-md border ${borderGlowClass} shadow-[0_14px_44px_rgba(8,145,178,0.24)] text-white overflow-hidden`}
      >
        {/* Holographic Corner Brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-cyan-300/80 rounded-tl-md z-10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-cyan-300/80 rounded-tr-md z-10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-300/75 rounded-bl-md z-10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-300/75 rounded-br-md z-10"
        />

        {/* Hairline Top Glow */}
        <div
          aria-hidden="true"
          className={`h-0.5 w-full shrink-0 bg-gradient-to-r ${accentTopGradient}`}
        />

        {/* Compact System Header */}
        <header className="shrink-0 px-4 py-2.5 sm:px-5 sm:py-3 border-b border-white/15 bg-white/[0.04] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10.5px] font-bold text-cyan-200">
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="truncate">{eyebrow}</span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-slate-200/85 truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {headerRight}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่างระบบ"
                title="ปิดหน้าต่างระบบ"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white/90 flex items-center justify-center shrink-0 cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Optional Fixed Top Tab / Filter Strip */}
        {topBar && (
          <div className="shrink-0 px-3.5 sm:px-5 py-2 border-b border-white/12 bg-white/[0.03]">
            {topBar}
          </div>
        )}

        {/* Scrollable Body (never overflows rotated or short landscape screens) */}
        <div className={`flex-1 min-h-0 overflow-y-auto ${bodyClassName}`}>{children}</div>

        {/* Optional Fixed Footer */}
        {footer && (
          <footer className="shrink-0 px-3.5 sm:px-5 py-2.5 border-t border-white/15 bg-white/[0.04]">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
