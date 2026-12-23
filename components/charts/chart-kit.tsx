import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatCompact } from "@/lib/format";

/** Shared chart palette — ultramarine, lime-dark, ink and muted tints. */
export const CHART_COLORS = {
  primary: "#2B2AD6",
  lime: "#8FA31E",
  limeBright: "#D9F24B",
  ink: "#151515",
  muted: "#B9B4A6",
  sky: "#7FB3E8",
  lilac: "#A58BE0",
  butter: "#E8C65A",
  blush: "#E58C7C",
  mint: "#6FBF8E",
  peach: "#EBA36A",
  grid: "#E3DFD3",
  axis: "#5B5953",
};

export const DONUT_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.lime,
  CHART_COLORS.sky,
  CHART_COLORS.blush,
  CHART_COLORS.lilac,
  CHART_COLORS.butter,
  CHART_COLORS.mint,
  CHART_COLORS.peach,
];

/** `$12.3K` style compact currency for axis ticks. */
export const compactUsd = (cents: number) => `$${formatCompact(Math.round((Number(cents) || 0) / 100))}`;

export interface ChartFrameProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  empty?: boolean;
  emptyMessage?: string;
  /** Height reserved for the chart body (keeps layout stable while loading). */
  height?: number;
}

export function ChartFrame({
  title,
  description,
  action,
  children,
  className,
  empty = false,
  emptyMessage = "No data yet — activity will appear here as it happens.",
  height = 280,
}: ChartFrameProps) {
  return (
    <section className={cn("card-base flex flex-col p-5 sm:p-6", className)} aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-ink-muted">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-5 min-w-0 flex-1" style={{ minHeight: empty ? undefined : height }}>
        {empty ? (
          <div
            className="flex items-center justify-center rounded-xl border border-dashed border-ink/15 bg-paper/60 px-6 text-center text-sm text-ink-muted"
            style={{ height }}
          >
            {emptyMessage}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export interface TooltipEntry {
  name?: string | number;
  value?: number | string | Array<number | string>;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  /** Formats a numeric value; defaults to a plain number. */
  valueFormatter?: (value: number, name: string) => string;
  /** Optional label override (e.g. full month name). */
  labelFormatter?: (label: string) => string;
}

/** Dark editorial tooltip shared by every chart. */
export function ChartTooltip({ active, payload, label, valueFormatter, labelFormatter }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const labelText = label === undefined || label === null ? "" : String(label);

  return (
    <div className="min-w-[150px] rounded-xl border border-ink bg-ink px-3.5 py-3 text-paper shadow-hard">
      {labelText ? (
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">
          {labelFormatter ? labelFormatter(labelText) : labelText}
        </p>
      ) : null}
      <ul className="mt-2 space-y-1.5">
        {payload.map((entry, index) => {
          const raw = Array.isArray(entry.value) ? entry.value[0] : entry.value;
          const numeric = Number(raw) || 0;
          const name = String(entry.name ?? entry.dataKey ?? "Value");
          const swatch = entry.color || (typeof entry.payload?.fill === "string" ? entry.payload.fill : CHART_COLORS.primary);
          return (
            <li key={`${name}-${index}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="inline-flex items-center gap-2 text-paper/75">
                <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: swatch }} aria-hidden="true" />
                {name}
              </span>
              <span className="font-mono font-semibold text-paper">
                {valueFormatter ? valueFormatter(numeric, name) : numeric.toLocaleString("en-US")}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
