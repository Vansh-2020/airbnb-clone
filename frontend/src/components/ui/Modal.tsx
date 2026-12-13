"use client";

import { ChevronLeft, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  /** Use a back chevron instead of an X (Airbnb uses this on full-screen sheets). */
  backButton?: boolean;
  bodyClassName?: string;
}

const SIZES = {
  sm: "md:max-w-[420px]",
  md: "md:max-w-[568px]",
  lg: "md:max-w-[780px]",
  xl: "md:max-w-[1032px]",
  full: "md:max-w-none md:h-full md:rounded-none",
};

/** Centered dialog on desktop, bottom sheet on mobile. Closes on Esc and backdrop click. */
export default function Modal({ open, onClose, title, children, footer, size = "md", backButton, bodyClassName }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-black/50" onClick={onClose} />
      <div
        className={`relative flex max-h-[94vh] w-full animate-slide-up flex-col overflow-hidden rounded-t-2xl bg-elevated shadow-panel md:max-h-[90vh] md:rounded-2xl ${SIZES[size]}`}
      >
        <div className="relative flex min-h-16 shrink-0 items-center justify-center border-b border-line px-4 md:px-6">
          <button
            onClick={onClose}
            className="absolute left-4 rounded-full p-2 hover:bg-soft"
            aria-label="Close"
          >
            {backButton ? <ChevronLeft size={18} /> : <X size={16} strokeWidth={2.5} />}
          </button>
          {title && <h2 className="px-10 text-center text-base font-extrabold">{title}</h2>}
        </div>
        <div className={`flex-1 overflow-y-auto ${bodyClassName ?? "p-4 md:p-6"}`}>{children}</div>
        {footer && <div className="shrink-0 border-t border-line px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6 md:pb-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
