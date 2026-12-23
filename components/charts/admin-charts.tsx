"use client";

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyPoint } from "@/lib/types";
import { formatCompact, formatNumber, formatUsd } from "@/lib/format";
import { CHART_COLORS, ChartFrame, ChartTooltip, DONUT_COLORS, compactUsd } from "./chart-kit";

const axisTick = { fill: CHART_COLORS.axis, fontSize: 11, fontFamily: "var(--font-mono)" };

const monthLabel = (label: string) => label;

export function RevenueOrdersChart({ data }: { data: MonthlyPoint[] }) {
  const empty = data.every((point) => !point.revenue && !point.orders);

  return (
    <ChartFrame
      title="Revenue & paid orders"
      description="Verified paid order totals over the last 12 months."
      empty={empty}
      height={300}
      action={
        <div className="flex items-center gap-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: CHART_COLORS.primary }} />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.lime }} />
            Orders
          </span>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }} interval="preserveStartEnd" />
          <YAxis
            yAxisId="revenue"
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={58}
            tickFormatter={(value) => compactUsd(Number(value))}
          />
          <YAxis
            yAxisId="orders"
            orientation="right"
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={34}
          />
          <Tooltip
            cursor={{ fill: "rgba(21,21,21,0.04)" }}
            content={
              <ChartTooltip
                valueFormatter={(value, name) => (name === "Revenue" ? formatUsd(value) : formatNumber(value))}
              />
            }
          />
          <Bar yAxisId="revenue" dataKey="revenue" name="Revenue" fill={CHART_COLORS.primary} radius={[5, 5, 0, 0]} maxBarSize={34} />
          <Line
            yAxisId="orders"
            type="monotone"
            dataKey="orders"
            name="Orders"
            stroke={CHART_COLORS.lime}
            strokeWidth={2.5}
            dot={{ r: 3, fill: CHART_COLORS.lime, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: CHART_COLORS.lime, stroke: CHART_COLORS.ink, strokeWidth: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function RegistrationsChart({ data }: { data: MonthlyPoint[] }) {
  const empty = data.every((point) => !point.count);

  return (
    <ChartFrame
      title="New registrations"
      description="Accounts created per month, split by buyers and sellers."
      empty={empty}
      height={260}
      action={
        <div className="flex items-center gap-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: CHART_COLORS.primary }} />
            Buyers
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: CHART_COLORS.limeBright }} />
            Sellers
          </span>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="pm-buyers" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.32} />
              <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="pm-sellers" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.lime} stopOpacity={0.4} />
              <stop offset="100%" stopColor={CHART_COLORS.lime} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={40} tickFormatter={(value) => formatCompact(Number(value))} />
          <Tooltip cursor={{ stroke: CHART_COLORS.ink, strokeDasharray: "3 3", strokeOpacity: 0.3 }} content={<ChartTooltip labelFormatter={monthLabel} />} />
          <Area
            type="monotone"
            dataKey="buyers"
            name="Buyers"
            stackId="accounts"
            stroke={CHART_COLORS.primary}
            strokeWidth={2}
            fill="url(#pm-buyers)"
          />
          <Area
            type="monotone"
            dataKey="sellers"
            name="Sellers"
            stackId="accounts"
            stroke={CHART_COLORS.lime}
            strokeWidth={2}
            fill="url(#pm-sellers)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CategoryDonutChart({
  data,
}: {
  data: { categorySlug: string; name: string; count: number; approved: number }[];
}) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const top = data.slice(0, 8);
  const empty = total === 0;

  return (
    <ChartFrame
      title="Catalog by category"
      description="Products across every status, grouped by category."
      empty={empty}
      height={300}
    >
      <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative mx-auto h-[220px] w-full max-w-[260px]">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={top}
                dataKey="count"
                nameKey="name"
                innerRadius={62}
                outerRadius={92}
                paddingAngle={2}
                stroke="#ffffff"
                strokeWidth={2}
              >
                {top.map((entry, index) => (
                  <Cell key={entry.categorySlug} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-[28px] font-bold leading-none tracking-tight text-ink">{formatNumber(total)}</span>
            <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Products</span>
          </div>
        </div>
        <ul className="space-y-2">
          {top.map((entry, index) => (
            <li key={entry.categorySlug} className="flex items-center justify-between gap-3 text-sm">
              <span className="inline-flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: DONUT_COLORS[index % DONUT_COLORS.length] }}
                  aria-hidden="true"
                />
                <span className="truncate text-ink">{entry.name}</span>
              </span>
              <span className="shrink-0 font-mono text-xs text-ink-muted">
                <span className="font-semibold text-ink">{entry.count}</span> · {entry.approved} live
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartFrame>
  );
}
