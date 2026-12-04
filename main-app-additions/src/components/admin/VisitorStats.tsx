"use client";

import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";

type Metric = "visits" | "visitors" | "nearby" | "searches" | "menus" | "directions" | "calls";
type Day = { day: string } & Partial<Record<Metric, number>>;

// Days follow Addis Ababa time, matching what the finder writes.
const addis = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Addis_Ababa" });
const dayKey = (daysAgo: number) => addis.format(new Date(Date.now() - daysAgo * 86_400_000));

const USES: { key: Metric; label: string }[] = [
  { key: "searches", label: "Searched" },
  { key: "nearby", label: "Used Near me" },
  { key: "menus", label: "Opened a menu" },
  { key: "directions", label: "Asked for directions" },
  { key: "calls", label: "Tapped call" },
];

const fmt = (n: number) => n.toLocaleString("en-US");

export function VisitorStats() {
  const [rows, setRows] = useState<Day[] | null>(null);

  useEffect(
    () =>
      onSnapshot(
        query(collection(db(), "finderStats"), orderBy("day", "desc"), limit(30)),
        (snap) => setRows(snap.docs.map((d) => d.data() as Day)),
        () => setRows([]),
      ),
    [],
  );

  const stats = useMemo(() => {
    const byDay = new Map((rows ?? []).map((r) => [r.day, r] as const));
    const days: Day[] = Array.from({ length: 30 }, (_, i) => byDay.get(dayKey(i)) ?? { day: dayKey(i) });
    const sum = (n: number, m: Metric) => days.slice(0, n).reduce((s, d) => s + (d[m] ?? 0), 0);
    return { days, sum };
  }, [rows]);

  if (rows === null) return <div className="h-48 animate-pulse rounded-3xl bg-ink/5" />;

  const { days, sum } = stats;
  const chart = days.slice(0, 14).reverse();
  const peak = Math.max(1, ...chart.map((d) => d.visitors ?? 0));
  const month = sum(30, "visitors");

  const blocks = [
    { label: "Today", visitors: sum(1, "visitors"), visits: sum(1, "visits") },
    { label: "Last 7 days", visitors: sum(7, "visitors"), visits: sum(7, "visits") },
    { label: "Last 30 days", visitors: month, visits: sum(30, "visits") },
  ];

  return (
    <section className="rounded-3xl border border-mist bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl">Finder traffic</h2>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {blocks.map((b) => (
          <div key={b.label} className="rounded-2xl bg-paper p-3 sm:p-4">
            <dt className="text-xs font-semibold text-muted sm:text-sm">{b.label}</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums leading-none sm:text-4xl">{fmt(b.visitors)}</dd>
            <dd className="mt-1.5 text-xs text-muted tabular-nums">{fmt(b.visits)} visits</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">
        Visitors count each device once a day. Visits count each time someone opens the finder.
      </p>

      <div className="mt-6 flex h-28 items-end gap-1.5" role="img" aria-label="Visitors per day, last 14 days">
        {chart.map((d, i) => {
          const v = d.visitors ?? 0;
          const today = i === chart.length - 1;
          return (
            <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${d.day}: ${v}`}>
              <span className="text-[10px] tabular-nums text-muted">{v > 0 ? v : ""}</span>
              <div
                className={`w-full rounded-t-md ${today ? "bg-turmeric" : "bg-leaf/70"}`}
                style={{ height: `${Math.max(v > 0 ? 6 : 2, (v / peak) * 100)}%`, opacity: v > 0 ? 1 : 0.25 }}
              />
              <span className="text-[10px] tabular-nums text-muted">{Number(d.day.slice(8))}</span>
            </div>
          );
        })}
      </div>

      <h3 className="mt-7 text-sm font-semibold">What visitors do (last 30 days)</h3>
      <ul className="mt-3 space-y-2.5">
        {USES.map(({ key, label }) => {
          const n = sum(30, key);
          const pct = month > 0 ? Math.min(100, Math.round((n / month) * 100)) : 0;
          return (
            <li key={key} className="flex items-center gap-3 text-sm">
              <span className="w-40 shrink-0 truncate font-semibold sm:w-48">{label}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className="block h-full rounded-full bg-turmeric" style={{ width: `${Math.max(n > 0 ? 3 : 0, pct)}%` }} />
              </span>
              <span className="w-24 shrink-0 text-right tabular-nums">
                <b>{fmt(n)}</b> <span className="text-muted">{pct}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
