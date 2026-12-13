"use client";

import { CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type ToastKind = "success" | "error" | "info";

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: { label: string; href: string };
  image?: string;
}

interface ToastApi {
  show: (message: string, opts?: { kind?: ToastKind; action?: Toast["action"]; image?: string }) => void;
  success: (message: string, opts?: { action?: Toast["action"]; image?: string }) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((toast) => toast.id !== id)), []);

  const show = useCallback<ToastApi["show"]>(
    (message, opts = {}) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { id, message, kind: opts.kind ?? "info", action: opts.action, image: opts.image }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value = useMemo<ToastApi>(
    () => ({
      show,
      success: (message, opts) => show(message, { ...opts, kind: "success" }),
      error: (message) => show(message, { kind: "error" }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-start md:px-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-center gap-3 rounded-xl bg-elevated p-3 pr-2 shadow-panel ring-1 ring-black/5 dark:ring-white/10"
            role="status"
          >
            {toast.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={toast.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
            ) : (
              <ToastIcon kind={toast.kind} />
            )}
            <p className="flex-1 text-sm font-semibold text-ink">{toast.message}</p>
            {toast.action && (
              <Link href={toast.action.href} className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold underline hover:bg-soft">
                {toast.action.label}
              </Link>
            )}
            <button
              onClick={() => dismiss(toast.id)}
              className="shrink-0 rounded-full p-1.5 hover:bg-soft"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === "success") return <CircleCheck className="shrink-0 text-emerald-600 dark:text-emerald-400" size={22} />;
  if (kind === "error") return <TriangleAlert className="shrink-0 text-brand" size={22} />;
  return <Info className="shrink-0 text-ink" size={22} />;
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
