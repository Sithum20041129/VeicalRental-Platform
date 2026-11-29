"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

interface ToastItem {
  id: string;
  title: string;
  tone: "success" | "error" | "info";
}

const ToastContext = React.createContext<{
  toast: (title: string, tone?: "success" | "error" | "info") => void;
}>({
  toast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);

  const toast = React.useCallback(
    (title: string, tone: "success" | "error" | "info" = "info") => {
      const id = `${Date.now()}-${Math.random()}`;
      setItems((prev) => [...prev, { id, title, tone }]);
      setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 sm:bottom-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              item.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : item.tone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-border bg-white text-ink"
            }`}
          >
            {item.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-cta" />
            ) : (
              <AlertCircle className="h-4 w-4 text-primary" />
            )}
            <span>{item.title}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() =>
                setItems((prev) => prev.filter((i) => i.id !== item.id))
              }
              className="ml-2 rounded p-0.5 hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastContext);
}
