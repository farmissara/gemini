import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  hideHeader?: boolean;
  maxWidthClass?: string;
  heightClass?: string;
  zIndexClass?: string;
  role?: 'dialog' | 'alertdialog';
  showMobileHandle?: boolean;
  bodyClassName?: string;
  surfaceClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
  fullscreen?: boolean;
  footer?: React.ReactNode;
  closeDisabled?: boolean;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let activeScrollLockCount = 0;
let previousBodyOverflow = '';

function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (activeScrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeScrollLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
    if (activeScrollLockCount === 0) {
      document.body.style.overflow = previousBodyOverflow;
    }
  };
}

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
    return true;
  });
}

export const BaseModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  title = '',
  subtitle,
  icon,
  headerActions,
  hideHeader = false,
  maxWidthClass = 'max-w-2xl',
  heightClass = 'max-h-[92dvh]',
  zIndexClass = 'z-[95]',
  role = 'dialog',
  showMobileHandle = false,
  bodyClassName = 'flex-1 min-h-0 overflow-y-auto p-4 sm:p-5',
  surfaceClassName = '',
  headerClassName = '',
  footerClassName = '',
  fullscreen = false,
  footer,
  closeDisabled = false,
  children,
}) => {
  const modalRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const releaseScrollLock = acquireBodyScrollLock();

    const rafId = window.requestAnimationFrame(() => {
      const container = modalRef.current;
      if (!container) return;
      if (container.contains(document.activeElement)) return;
      const focusables = getFocusableElements(container);
      const preferredTarget =
        container.querySelector<HTMLElement>('[data-autofocus="true"]') ||
        focusables.find((el) => el.getAttribute('aria-label') !== 'ปิดหน้าต่าง') ||
        focusables[0] ||
        container;
      preferredTarget.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !closeDisabled) {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const container = modalRef.current;
        if (!container) return;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          event.preventDefault();
          container.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !container.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !container.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      releaseScrollLock();
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        window.requestAnimationFrame(() => prev.focus({ preventScroll: true }));
      }
    };
  }, [isOpen, closeDisabled]);

  if (!isOpen || typeof document === 'undefined') return null;

  const hasVisibleTitle = !hideHeader && Boolean(title);

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex ${fullscreen ? 'items-stretch p-0' : 'items-end sm:items-center p-0 sm:p-4'} justify-center bg-slate-950/60 backdrop-blur-[2px]`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose();
      }}
    >
      <section
        ref={modalRef}
        tabIndex={-1}
        role={role}
        aria-modal="true"
        aria-labelledby={hasVisibleTitle ? titleId : undefined}
        aria-label={!hasVisibleTitle && typeof title === 'string' && title ? title : undefined}
        className={`modal-enter w-full ${fullscreen ? 'max-w-none h-dvh max-h-dvh rounded-none border-0' : `${maxWidthClass} ${heightClass} rounded-t-2xl sm:rounded-2xl border border-[var(--color-border)]`} flex flex-col overflow-hidden bg-[var(--color-card)] text-[var(--color-text-body)] shadow-2xl focus:outline-none ${surfaceClassName}`}
      >
        {showMobileHandle && (
          <div className="no-print pt-2 pb-0.5 flex justify-center sm:hidden shrink-0">
            <span className="w-10 h-1 rounded-full bg-[var(--color-border)]" aria-hidden="true" />
          </div>
        )}

        {!hideHeader && (
          <header className={`no-print px-4 sm:px-5 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-between gap-3 shrink-0 ${headerClassName}`}>
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div className="h-9 w-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <h2 id={titleId} className="text-sm sm:text-base font-bold text-[var(--color-text-title)] truncate">
                  {title}
                </h2>
                {subtitle && (
                  <div className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                disabled={closeDisabled}
                aria-label="ปิดหน้าต่าง"
                className="btn-icon-tool shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>
        )}

        <div className={bodyClassName}>
          {children}
        </div>

        {footer && (
          <footer className={`no-print px-4 sm:px-5 py-3 border-t border-[var(--color-border)] bg-[var(--color-card-subtle)] flex flex-wrap items-center justify-end gap-2 shrink-0 ${footerClassName}`}>
            {footer}
          </footer>
        )}
      </section>
    </div>,
    document.body,
  );
};

