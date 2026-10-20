"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode
} from "react";

import { Toast, type ToastTone } from "./toast";

export interface ToastInput {
  tone: ToastTone;
  title: string;
  description?: string;
  /** Milliseconds before auto-dismiss. Default 5000. */
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
}

interface ToastContextValue {
  show: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 0;

/**
 * Global toast provider. Wrap the application root; then any client
 * component can call `useToast().show({ tone, title, ... })`.
 *
 * Toasts auto-dismiss after `durationMs` (default 5s), stack bottom-right,
 * and can be manually closed. They are announced to screen readers via
 * `role="status"` (success/info) or `role="alert"` (warning/error).
 *
 * The `AnimatePresence` handles enter/exit animations: a toast slides in
 * from the right, then slides out. This is the only place in the app
 * where a right-slide is used; everywhere else the motion is vertical.
 * That is deliberate — a toast arriving from off-screen right mimics a
 * notification panel and is instantly recognized.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const show = useCallback((input: ToastInput) => {
    const id = `toast-${++nextId}`;
    const duration = input.durationMs ?? 5000;
    setToasts((current) => [...current, { ...input, id }]);
    if (duration > 0) {
      window.setTimeout(() => {
        setToasts((current) => current.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className="pointer-events-auto"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <Toast
                tone={toast.tone}
                title={toast.title}
                description={toast.description}
                onClose={() => dismiss(toast.id)}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside a ToastProvider");
  }
  return ctx;
}