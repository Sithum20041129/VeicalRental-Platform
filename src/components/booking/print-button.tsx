"use client";

import * as React from "react";
import { Check, Copy, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyBookingNumber({ bookingNumber }: { bookingNumber: string }) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(bookingNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <>
          <Check className="h-4 w-4 text-cta" /> Copied
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" /> Copy number
        </>
      )}
    </Button>
  );
}

export function PrintButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
    >
      <Printer className="h-4 w-4" />
      Print / Save PDF
    </Button>
  );
}
