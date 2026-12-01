import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-raised text-ink-secondary border-border",
  blue: "bg-charcoal text-white border-charcoal",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200",
  amber: "bg-brand text-brand-foreground border-brand font-semibold",
  red: "bg-danger-bg text-danger border-red-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
