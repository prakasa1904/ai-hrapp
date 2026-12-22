import { toast, dismissToast, type ToastTone } from './toast';

export interface UseToast {
  toast: (options: {
    tone?: ToastTone;
    title: string;
    description?: string;
    duration?: number;
  }) => number;
  dismiss: (id: number) => void;
}

export function useToast(): UseToast {
  return { toast, dismiss: dismissToast };
}
