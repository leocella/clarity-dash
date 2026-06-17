"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { EnrichedCampaignInsight } from "@/lib/types";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import clsx from "clsx";

type SortKey = "spend" | "impressions" | "clicks" | "ctr" | "cpc" | "conversions";
type Tab = "all" | "ACTIVE" | "PAUSED";

const COLUMNS: { key: SortKey | "campaignName"; label: string; numeric: boolean }[] = [
  { key: "campaignName", label: "Campanha", numeric: false },
  { key: "spend", label: "Gasto", numeric: true },
  { key: "impressions", label: "Impressões", numeric: true },
  { key: "clicks", label: "Cliques", numeric: true },
  { key: "ctr", label: "CTR", numeric: true },
  { key: "cpc", label: "CPC", numeric: true },
  { key: "conversions", label: "Conversões", numeric: true },
];

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "ACTIVE", label: "Ativas" },
  { key: "PAUSED", label: "Pausadas" },
];

export function CampaignTable({ data }: { data: EnrichedCampaignInsight[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [desc, setDesc] = useState(true);
  const [tab, setTab] = useState<Tab>("all");

  const filtered =
    tab === "all" ? data : data.filter((c) => c.status === tab);

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    return desc ? bv - av : av - bv;
  });

  function toggleSort(key: SortKey) {
    if (key === sortKey) setDesc(!desc);
    else {
      setSortKey(key);
      setDesc(true);
    }
  }

  function renderCell(c: EnrichedCampaignInsight, key: string) {
    switch (key) {
      case "spend":       return formatCurrency(c.spend);
      case "cpc":         return formatCurrency(c.cpc);
      case "impressions": return formatNumber(c.impressions);
      case "clicks":      return formatNumber(c.clicks);
      case "conversions": return formatNumber(c.conversions);
      case "ctr":         return formatPercent(c.ctr);
      default:            return "";
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* Abas de filtro por status */}
      <div className="flex gap-1 border-b border-border px-4 pt-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={clsx(
              "px-3 py-2.5 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-b-2 border-accent text-text-primary"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={clsx(
                    "px-4 py-3 font-medium",
                    col.numeric ? "text-right" : "text-left"
                  )}
                >
                  {col.key === "campaignName" ? (
                    col.label
                  ) : (
                    <button
                      onClick={() => toggleSort(col.key as SortKey)}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      {col.label}
                      {sortKey === col.key &&
                        (desc ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ))}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr
                key={c.campaignId}
                className="border-b border-border/50 transition-colors last:border-0 hover:bg-surface-hover"
              >
                <td className="max-w-[260px] truncate px-4 py-3 text-text-primary">
                  {c.campaignName}
                </td>
                {COLUMNS.slice(1).map((col) => (
                  <td
                    key={col.key}
                    className="px-4 py-3 text-right tabular text-text-muted"
                  >
                    {renderCell(c, col.key)}
                  </td>
                ))}
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="px-4 py-10 text-center text-text-dim"
                >
                  Nenhuma campanha com dados no período selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
