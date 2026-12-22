import { useCallback, useEffect, useState } from 'react';
import { createElement } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

import { AlertTriangle, CircleCheck, CircleX, Info, X } from 'lucide-react';

import { Button } from '../button';
import { dismissToast, getToastsSnapshot, subscribe, type ToastData } from './toast';

type ToastPhase = 'enter' | 'leaving';

interface ToastItem extends ToastData {
  phase: ToastPhase;
}

const TONE_CLASSES: Record<ToastData['tone'], string> = {
  info: 'text-slate-500',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
  error: 'text-rose-600',
};

const TONE_ICONS = {
  info: Info,
  success: CircleCheck,
  warning: AlertTriangle,
  error: CircleX,
} as const;

function ToastCard({ toast, phase }: { toast: ToastData; phase: ToastPhase }) {
  const Icon = TONE_ICONS[toast.tone];
  return (
    <article
      aria-live="polite"
      className={[
        'pointer-events-auto flex items-start gap-3 overflow-hidden rounded-xl border border-border bg-surface p-3 shadow-card',
        phase === 'leaving' ? 'transition-opacity duration-200 opacity-0' : '',
      ].join(' ')}
    >
      <div className={TONE_CLASSES[toast.tone]}>{createElement(Icon, { size: 16 })}</div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-semibold text-foreground">{toast.title}</p>
        {toast.description !== undefined && (
          <p className="text-xs leading-5 text-muted-foreground">{toast.description}</p>
        )}
      </div>
      <Button
        aria-hidden="true"
        className="shrink-0 p-0 text-muted-foreground hover:bg-muted"
        onClick={() => { dismissToast(toast.id); }}
      >
        <X aria-hidden="true" size={16} strokeWidth={2} />
      </Button>
    </article>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>(() =>
    getToastsSnapshot().map((toast) => ({ ...toast, phase: 'enter' })),
  );

  const applyQueue = useCallback((queue: readonly ToastData[]) => {
    setItems((previous) => {
      const previousById = new Map(previous.map((item) => [item.id, item]));
      const next: ToastItem[] = queue.map((toast) => ({
        ...toast,
        ...(previousById.get(toast.id) ?? {}),
        phase: 'enter',
      }));
      for (const previous of previousById.values()) {
        if (!queue.some((entry) => entry.id === previous.id)) {
          next.push({ ...previous, phase: 'leaving' });
        }
      }
      return next;
    });
  }, []);

  useEffect(() => subscribe(applyQueue), [applyQueue]);

  useEffect(() => {
    const leavingIds = items
      .filter((item) => item.phase === 'leaving')
      .map((item) => item.id);
    if (leavingIds.length === 0) {
      return undefined;
    }
    const timers = leavingIds.map((id) =>
      setTimeout(() => {
        setItems((current) =>
          current.filter((entry) => !(entry.phase === 'leaving' && entry.id === id)),
        );
      }, 200),
    );
    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [items]);

  return (
    <>
      {children}
      {createPortal(
        <div className="fixed inset-0 z-50 pointer-events-none">
          {items.length > 0 && (
            <div aria-hidden={false} className="absolute bottom-8 right-0 top-8 w-72 pr-6" role="status">
              {items.map((item) => (
                <div key={item.id} className="py-1.5">
                  <ToastCard phase={item.phase} toast={item} />
                </div>
              ))}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
