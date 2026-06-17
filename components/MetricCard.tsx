import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import clsx from "clsx";

interface MetricCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  // variação % vs período anterior (opcional)
  delta?: number;
  // quando true, queda é boa (ex: CPC, custo por conversão)
  invertColors?: boolean;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  delta,
  invertColors = false,
}: MetricCardProps) {
  const hasDelta = typeof delta === "number" && delta !== 0;
  const isUp = (delta || 0) > 0;
  // boa = subiu e não é métrica de custo, OU caiu e é métrica de custo
  const isGood = invertColors ? !isUp : isUp;

  return (
    <div className="rounded-xl border border-border bg-surface p-5 transition-colors hover:bg-surface-hover">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-text-muted">{label}</span>
        <Icon className="h-4 w-4 text-text-dim" strokeWidth={2} />
      </div>

      <div className="mt-3 text-2xl font-semibold tabular text-text-primary">
        {value}
      </div>

      {hasDelta && (
        <div className="mt-2 flex items-center gap-1 text-xs">
          {isUp ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          <span
            className={clsx(
              "font-medium tabular",
              isGood ? "text-success" : "text-danger"
            )}
          >
            {Math.abs(delta!).toFixed(1)}%
          </span>
          <span className="text-text-dim">vs. período anterior</span>
        </div>
      )}
    </div>
  );
}
