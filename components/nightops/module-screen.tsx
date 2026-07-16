"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, ChevronDown, CircleDot, Download, Filter, Plus, Search, SlidersHorizontal } from "lucide-react";
import type { ModuleConfig } from "@/lib/nightops/types";

const toneClass = {
  positive: "text-emerald-300",
  warning: "text-amber-300",
  danger: "text-red-300",
  neutral: "text-zinc-300",
};

export function ModuleScreen({ config, venueSlug }: { config: ModuleConfig; venueSlug: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(config.filters[0] ?? "All");
  const rows = useMemo(() => config.rows.filter((r) => `${r.primary} ${r.secondary} ${r.status}`.toLowerCase().includes(query.toLowerCase())), [config.rows, query]);

  return (
    <main className="min-h-screen bg-[#070909] text-zinc-100">
      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(48,211,139,.13),transparent_32%),linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01))]">
          <div className="border-b border-white/8 px-5 py-6 sm:px-7 lg:px-9 lg:py-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[10px] font-semibold tracking-[.28em] text-emerald-300/80">{config.eyebrow}</p>
                <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">{config.title}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">{config.description}</p>
                <p className="mt-2 text-xs text-zinc-600">Venue scope: {venueSlug}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 text-xs text-zinc-300 hover:bg-white/[.06]"><Download size={15}/> Export</button>
                <button className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-400 px-4 text-xs font-semibold text-black hover:bg-emerald-300"><Plus size={16}/> {config.actions[0]}</button>
              </div>
            </div>
          </div>

          <div className="grid gap-px bg-white/8 sm:grid-cols-2 xl:grid-cols-4">
            {config.metrics.map((metric) => (
              <div key={metric.label} className="bg-[#0a0d0c] px-5 py-5 sm:px-6">
                <p className="text-[11px] uppercase tracking-[.18em] text-zinc-500">{metric.label}</p>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <span className="text-3xl font-medium">{metric.value}</span>
                  <span className={`text-xs ${toneClass[metric.tone ?? "neutral"]}`}>{metric.change}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-white/10 bg-[#0a0c0c]">
          <div className="flex flex-col gap-3 border-b border-white/8 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={16}/>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search records..." className="h-10 w-full rounded-lg border border-white/10 bg-black/30 pl-9 pr-3 text-sm outline-none placeholder:text-zinc-700 focus:border-emerald-400/50"/>
            </div>
            <div className="flex gap-2">
              <label className="relative">
                <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 appearance-none rounded-lg border border-white/10 bg-black/30 pl-3 pr-9 text-xs text-zinc-300 outline-none">
                  {config.filters.map((item) => <option key={item}>{item}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14}/>
              </label>
              <button className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-black/30 text-zinc-500 hover:text-white"><SlidersHorizontal size={16}/></button>
            </div>
          </div>

          <div className="hidden grid-cols-[1.4fr_.8fr_.7fr_.7fr_40px] gap-4 border-b border-white/8 px-5 py-3 text-[10px] uppercase tracking-[.16em] text-zinc-600 md:grid">
            <span>Record</span><span>Venue</span><span>Status</span><span>Updated</span><span></span>
          </div>

          <div className="divide-y divide-white/7">
            {rows.map((row) => (
              <button key={row.id} className="grid w-full gap-3 px-4 py-4 text-left transition hover:bg-white/[.025] md:grid-cols-[1.4fr_.8fr_.7fr_.7fr_40px] md:items-center md:px-5">
                <div><p className="text-sm text-zinc-200">{row.primary}</p><p className="mt-1 text-xs text-zinc-600 md:hidden">{row.secondary}</p></div>
                <span className="hidden text-xs text-zinc-500 md:block">{row.secondary}</span>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/8 bg-white/[.025] px-2 py-1 text-[11px] text-zinc-400"><CircleDot size={10} className="text-emerald-400"/>{row.status}</span>
                <span className="text-xs text-zinc-600">{row.meta}</span>
                <ArrowUpRight size={15} className="text-zinc-700"/>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
