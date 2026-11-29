"use client";

import * as React from "react";
import { Check, ChevronDown, MapPin, Search } from "lucide-react";
import * as Popover from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

export interface CityOption {
  id: string;
  name: string;
  slug: string;
  region?: string | null;
}

export function CityCombobox({
  cities,
  value,
  onChange,
  placeholder = "Select a city",
  id,
  disabled = false,
}: {
  cities: CityOption[];
  value: string;
  onChange: (cityId: string) => void;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const selected = cities.find((c) => c.id === value);
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.region ?? "").toLowerCase().includes(q)
    );
  }, [cities, query]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(
            "flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-left text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:bg-slate-50",
            !selected && "text-slate-400"
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">
              {selected ? selected.name : placeholder}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[240px] rounded-xl border border-border bg-white p-2 shadow-xl"
        >
          <div className="flex items-center gap-2 border-b border-border px-2 pb-2">
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
              autoFocus
            />
          </div>
          <div className="mt-1 max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                No matching city found
              </p>
            ) : (
              filtered.map((city) => {
                const active = city.id === value;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      onChange(city.id);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100",
                      active && "bg-blue-50 font-semibold text-primary"
                    )}
                  >
                    <span>
                      {city.name}
                      {city.region ? (
                        <span className="ml-1.5 text-xs text-slate-500">
                          {city.region}
                        </span>
                      ) : null}
                    </span>
                    {active && <Check className="h-4 w-4 text-primary" />}
                  </button>
                );
              })
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
