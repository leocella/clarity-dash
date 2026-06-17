"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { DatePreset } from "@/lib/types";
import clsx from "clsx";

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: "last_7d", label: "7 dias" },
  { value: "last_14d", label: "14 dias" },
  { value: "last_30d", label: "30 dias" },
  { value: "this_month", label: "Este mês" },
  { value: "last_month", label: "Mês passado" },
];

export function DateRangePicker() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = (searchParams.get("period") as DatePreset) || "last_30d";

  function select(preset: DatePreset) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", preset);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-surface p-1">
      {PRESETS.map((p) => (
        <button
          key={p.value}
          onClick={() => select(p.value)}
          className={clsx(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            current === p.value
              ? "bg-accent text-white"
              : "text-text-muted hover:text-text-primary"
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
