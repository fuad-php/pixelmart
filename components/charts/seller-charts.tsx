"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyPoint } from "@/lib/types";
import { formatUsd } from "@/lib/format";
import { CHART_COLORS, ChartFrame, ChartTooltip, compactUsd } from "./chart-kit";

const axisTick = { fill: CHART_COLORS.axis, fontSize: 11, fontFamily: "var(--font-mono)" };

/** Seller monthly gross vs net earnings (after the platform commission). */
export function SellerMonthlyChart({ data, rate = 0.1 }: { data: MonthlyPoint[]; rate?: number }) {
  const empty = data.every((point) => !point.gross);
  const commissionPct = Math.round(rate * 100);

  return (
    <ChartFrame
      title="Monthly sales & earnings"
      description={`Gross sales compared with your net payout after the ${commissionPct}% platform fee.`}
      empty={empty}
      height={300}
      action={
        <div className="flex items-center gap-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: CHART_COLORS.primary }} />
            Gross
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: CHART_COLORS.limeBright }} />
            Net
          </span>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -10, bottom: 0 }} barGap={3}>
          <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }} interval="preserveStartEnd" />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} width={58} tickFormatter={(value) => compactUsd(Number(value))} />
          <Tooltip
            cursor={{ fill: "rgba(21,21,21,0.04)" }}
            content={<ChartTooltip valueFormatter={(value) => formatUsd(value)} />}
          />
          <Bar dataKey="gross" name="Gross" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} maxBarSize={18} />
          <Bar dataKey="net" name="Net" fill={CHART_COLORS.limeBright} stroke={CHART_COLORS.ink} strokeWidth={1} radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
