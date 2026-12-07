"use client";

import { useRef, useState } from "react";
import { formatCompact } from "@/lib/utils";

/**
 * Visitors (area, left axis) and revenue (bars, right axis) per day on one
 * chart, revenue-first: a spike in visitors that brings no revenue reads at a
 * glance, and so does a quiet day that sold. Same treatment as the dashboard's
 * other charts; hover shows the day's numbers. Client component for the hover.
 */
const V = "var(--cat-1)";
const M = "var(--cat-3, #f59e0b)";

export function VisitorsRevenueChart({ days }: { days: { day: string; visitors: number; revenue: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const n = days.length;
  if (n === 0 || !days.some((d) => d.visitors > 0 || d.revenue > 0)) {
    return <p className="text-sm text-muted-foreground">Visitors and revenue will chart here as they come in.</p>;
  }

  const W = 760;
  const H = 230;
  const L = 42;
  const R = 46;
  const T = 12;
  const B = 28;
  const pw = W - L - R;
  const ph = H - T - B;

  const niceMax = (x: number) => {
    if (x <= 0) return 1;
    const e = Math.pow(10, String(Math.round(x)).length - 1);
    return Math.ceil(x / e) * e;
  };
  const vMax = niceMax(Math.max(...days.map((d) => d.visitors)));
  const mMax = niceMax(Math.max(...days.map((d) => d.revenue), 1));
  const slot = pw / n;
  const xAt = (i: number) => L + slot * i + slot / 2;
  const yV = (v: number) => T + ph - (v / vMax) * ph;
  const yM = (v: number) => T + ph - (v / mMax) * ph;

  const lineD = days.map((d, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)} ${yV(d.visitors).toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${xAt(n - 1).toFixed(1)} ${T + ph} L${xAt(0).toFixed(1)} ${T + ph} Z`;
  const barW = Math.max(3, slot * 0.55);

  const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const ticks = n <= 1 ? [0] : [0, Math.round(n / 3), Math.round((2 * n) / 3), n - 1];

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    setHover(Math.min(n - 1, Math.max(0, Math.floor((x - L) / slot))));
  };
  const hv = hover != null ? days[hover] : null;
  const totalRevenue = days.reduce((s, d) => s + d.revenue, 0);

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm" style={{ background: V }} /> Visitors
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm" style={{ background: M }} /> Revenue{totalRevenue === 0 ? " (none yet)" : ""}
        </span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-56 w-full"
        role="img"
        aria-label={`Visitors and revenue per day over the last ${n} days`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="vr-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={V} stopOpacity={0.22} />
            <stop offset="100%" stopColor={V} stopOpacity={0} />
          </linearGradient>
        </defs>

        {[0, 1, 2].map((g) => {
          const gy = T + (ph / 2) * g;
          return (
            <g key={g}>
              <line x1={L} y1={gy} x2={L + pw} y2={gy} stroke="hsl(var(--border))" strokeWidth={1} strokeDasharray={g === 2 ? "0" : "3 4"} />
              <text x={L - 8} y={gy + 4} textAnchor="end" fill="hsl(var(--muted-foreground))" style={{ fontSize: 10 }}>
                {formatCompact(Math.round(vMax - (vMax / 2) * g))}
              </text>
              <text x={L + pw + 8} y={gy + 4} textAnchor="start" fill="hsl(var(--muted-foreground))" style={{ fontSize: 10 }}>
                ${formatCompact(Math.round(mMax - (mMax / 2) * g))}
              </text>
            </g>
          );
        })}

        {ticks.map((i) => (
          <text key={i} x={xAt(i)} y={H - 9} textAnchor="middle" fill="hsl(var(--muted-foreground))" style={{ fontSize: 10 }}>
            {fmtDay(days[i].day)}
          </text>
        ))}

        {days.map((d, i) =>
          d.revenue > 0 ? (
            <rect key={d.day} x={xAt(i) - barW / 2} y={yM(d.revenue)} width={barW} height={T + ph - yM(d.revenue)} rx={2} fill={M} opacity={0.85} />
          ) : null,
        )}

        <path d={areaD} fill="url(#vr-area)" />
        <path d={lineD} fill="none" stroke={V} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />

        {hv && (
          <>
            <line x1={xAt(hover!)} y1={T} x2={xAt(hover!)} y2={T + ph} stroke="hsl(var(--border))" strokeWidth={1} />
            <circle cx={xAt(hover!)} cy={yV(hv.visitors)} r={3.5} fill={V} stroke="hsl(var(--card))" strokeWidth={2} />
          </>
        )}
      </svg>

      {hv && (
        <div
          className="pointer-events-none absolute top-6 z-10 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs text-background shadow-lg"
          style={{ left: `${(xAt(hover!) / W) * 100}%` }}
        >
          <div className="font-semibold">{fmtDay(hv.day)}</div>
          <div className="mt-0.5 tabular-nums">{hv.visitors.toLocaleString("en-US")} visitors</div>
          <div className="tabular-nums">${hv.revenue.toLocaleString("en-US")} revenue</div>
        </div>
      )}
    </div>
  );
}
