"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CampaignInsight } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-xl">
      <p className="max-w-[220px] truncate text-xs text-text-muted">{item.campaignName}</p>
      <p className="text-sm font-semibold tabular text-text-primary">
        {formatCurrency(item.spend)}
      </p>
    </div>
  );
}

// Trunca nomes longos no eixo Y
function shortName(name: string, max = 22) {
  return name.length > max ? name.slice(0, max) + "…" : name;
}

export function TopCampaignsChart({ data }: { data: CampaignInsight[] }) {
  const top = [...data].sort((a, b) => b.spend - a.spend).slice(0, 8);

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h3 className="text-sm font-medium text-text-muted">
        Campanhas por gasto (top 8)
      </h3>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={top}
            layout="vertical"
            margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
          >
            <CartesianGrid stroke="#2A2D3E" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="campaignName"
              tick={{ fill: "#94A3B8", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={150}
              tickFormatter={shortName}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "#222633" }} />
            <Bar dataKey="spend" radius={[0, 4, 4, 0]} barSize={18}>
              {top.map((_, i) => (
                <Cell key={i} fill="#4F6EF7" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
