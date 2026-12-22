export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastData {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  duration?: number;
}

const DEFAULT_DURATIONS: Record<ToastTone, number> = {
  info: 5000,
  success: 5000,
  warning: 7000,
  error: 8000,
};

type Listener = (queue: readonly ToastData[]) => void;

const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let queue: ToastData[] = [];
let nextId = 1;

function emit(): void {
  const snapshot = [...queue];
  for (const listener of [...listeners]) {
    listener(snapshot);
  }
}

export function toast(options: {
  tone?: ToastTone;
  title: string;
  description?: string;
  duration?: number;
}): number {
  const tone = options.tone ?? 'info';
  const data: ToastData = {
    id: nextId,
    tone,
    title: options.title,
    description: options.description,
    duration: options.duration ?? DEFAULT_DURATIONS[tone],
  };
  nextId += 1;

  queue = [...queue, data];
  emit();

  const timer = setTimeout(() => { dismissToast(data.id); }, data.duration);
  timers.set(data.id, timer);

  return data.id;
}

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
  if (queue.some((entry) => entry.id === id)) {
    queue = queue.filter((entry) => entry.id !== id);
    emit();
  }
}

export function getToastsSnapshot(): readonly ToastData[] {
  return [...queue];
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  listener(getToastsSnapshot());
  return () => {
    listeners.delete(listener);
  };
}
