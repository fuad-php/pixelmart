import type { ReactNode, ThHTMLAttributes, TdHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** White card with horizontal scroll on small screens for dashboard tables. */
export function TableCard({
  children,
  className,
  footer,
}: {
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <div className={cn("card-base overflow-hidden", className)}>
      <div className="overflow-x-auto thin-scrollbar">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">{children}</table>
      </div>
      {footer ? <div className="border-t border-line bg-paper/60 px-5 py-3.5">{footer}</div> : null}
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-line bg-paper/80">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ children, className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

export function Tr({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn("align-middle transition-colors hover:bg-paper/50", className)}>{children}</tr>;
}

export function Td({ children, className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-3.5 text-ink first:pl-5 last:pr-5", className)} {...props}>
      {children}
    </td>
  );
}

/** Filter bar that sits above tables (search input + selects). */
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("card-base flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center", className)}>
      {children}
    </div>
  );
}

/** Small empty state rendered inside a table card. */
export function TableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-12 text-center text-sm text-ink-muted">
        {children}
      </td>
    </tr>
  );
}
