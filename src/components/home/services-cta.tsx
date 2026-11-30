"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_SITE_SERVICES,
  type SiteService,
} from "@/server/services/site-services";

export function ServicesCta({
  services = DEFAULT_SITE_SERVICES,
}: {
  services?: SiteService[];
}) {
  const list = services.length > 0 ? services : DEFAULT_SITE_SERVICES;
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const cardRefs = React.useRef<Array<HTMLAnchorElement | null>>([]);

  React.useEffect(() => {
    if (open || list.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % list.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [open, list.length]);

  React.useEffect(() => {
    if (!open) return;
    const target = cardRefs.current[selectedIndex];
    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [open, selectedIndex]);

  const safeIndex = activeIndex % list.length;

  function handleToggle() {
    if (!open) {
      setSelectedIndex(safeIndex);
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  return (
    <div className="mt-8">
      <Button
        type="button"
        variant="cta"
        size="lg"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={`Service: ${list[safeIndex].title}. Click to view all services.`}
      >
        <span className="relative block w-36 overflow-hidden text-left">
          <span
            className="flex transition-transform duration-300 ease-smooth"
            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
          >
            {list.map((service) => (
              <span key={service.id} className="w-full shrink-0 whitespace-nowrap">
                {service.title}
              </span>
            ))}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ease-smooth ${
            open ? "rotate-180" : ""
          }`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </Button>

      {open && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
          {list.map((service, index) => {
            const isSelected = index === selectedIndex;
            return (
              <Link
                key={service.id}
                href={service.href}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className={`group flex min-w-[216px] shrink-0 snap-center flex-col justify-between rounded-xl border p-4 transition-colors duration-150 ease-smooth ${
                  isSelected
                    ? "border-primary bg-raised"
                    : "border-border bg-card hover:border-ink/25 hover:bg-raised"
                }`}
              >
                <div>
                  <div className="text-sm font-medium text-ink">
                    {service.title}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {service.description}
                  </div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <span>Open</span>
                  <ArrowRight
                    className="h-3.5 w-3.5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
