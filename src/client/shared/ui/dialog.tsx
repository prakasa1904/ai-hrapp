import { createPortal } from 'react-dom';
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

import { X } from 'lucide-react';

import { IconButton } from './icon-button';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export interface DialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
  closeOnOverlayClick?: boolean;
}

function focusablesOf(panel: HTMLDivElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  className,
  closeOnOverlayClick = true,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open || panelRef.current === null || typeof document.activeElement === 'undefined') {
      return undefined;
    }

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    document.documentElement.classList.add('overflow-hidden');

    const focusables = focusablesOf(panelRef.current);
    focusables[0]?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onOpenChange?.(false);
        return;
      }
      if (event.key !== 'Tab' || focusables.length === 0) {
        return;
      }
      const currentIndex = focusables.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && currentIndex <= 0) {
        event.preventDefault();
        focusables[focusables.length - 1]?.focus();
      } else if (!event.shiftKey && currentIndex >= focusables.length - 1) {
        event.preventDefault();
        focusables[0]?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('overflow-hidden');
      previouslyFocused?.focus();
    };
  }, [open, onOpenChange]);

  if (!open) {
    return undefined;
  }

  return createPortal(
    <div className="fixed inset-0 z-50" role="presentation">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        onClick={closeOnOverlayClick ? () => onOpenChange?.(false) : undefined}
      />
      <div
        ref={panelRef}
        aria-labelledby={titleId}
        aria-modal="true"
        className={[
          'animate-in zoom-in-95 fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2',
          'overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-dialog',
          className ?? '',
        ].join(' ')}
        role="dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <IconButton
            aria-label="Close"
            icon={X}
            onClick={() => onOpenChange?.(false)}
            size="sm"
          />
        </div>
        <div className="mt-4 py-1">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
