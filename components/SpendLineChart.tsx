"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailySpend } from "@/lib/types";
import { formatCurrency, formatCompact } from "@/lib/format";

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const date = new Date(label + "T00:00:00");
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-xl">
      <p className="text-xs text-text-muted">
        {date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
      </p>
      <p className="text-sm font-semibold tabular text-text-primary">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

export function SpendLineChart({ data }: { data: DailySpend[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h3 className="text-sm font-medium text-text-muted">Gasto por dia</h3>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F6EF7" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#4F6EF7" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#2A2D3E" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "#64748B", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#2A2D3E" }}
              tickFormatter={(d) =>
                new Date(d + "T00:00:00").toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                })
              }
              minTickGap={24}
            />
            <YAxis
              tick={{ fill: "#64748B", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCompact(v)}
              width={56}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#4F6EF7", strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="spend"
              stroke="#4F6EF7"
              strokeWidth={2}
              fill="url(#spendGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
