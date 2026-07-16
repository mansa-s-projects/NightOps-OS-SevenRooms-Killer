"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, LayoutGrid, Users, CalendarDays, BookOpen, Megaphone, ShieldCheck, AlertTriangle, Radio, BarChart3, Command } from "lucide-react";
import { useState } from "react";

const sections = [
  { label: "Command", icon: Command, href: "command" },
  { label: "Calendar", icon: CalendarDays, href: "calendar" },
  { label: "Reservations", icon: BookOpen, href: "reservations" },
  { label: "Floor & Tables", icon: LayoutGrid, children: [["Live Floor","floor/live"],["Table Inventory","floor/inventory"],["Zones & Sections","floor/zones"],["Floor Plan Editor","floor/editor"],["Staff Deployment","floor/deployment"],["Plan Versions","floor/versions"],["Revenue Heatmaps","floor/revenue-heatmaps"],["Floor Settings","floor/settings"]] },
  { label: "Staff", icon: Users, children: [["Workforce Command","staff"],["Team Directory","staff/directory"],["Departments & Roles","staff/departments"],["Schedule & Rotas","staff/schedule"],["Attendance","staff/attendance"],["Live Deployment","staff/deployment"],["Tasks & Checklists","staff/tasks"],["Performance","staff/performance"],["Payroll Inputs","staff/payroll"],["Uniforms & Assets","staff/assets"],["Documents & Compliance","staff/compliance"],["Time Off","staff/time-off"],["Training","staff/training"],["Workforce Reports","staff/reports"],["Staff Settings","staff/settings"]] },
  { label: "Promoters", icon: Megaphone, href: "promoters" },
  { label: "Approvals", icon: ShieldCheck, href: "approvals", badge: "7" },
  { label: "Incidents", icon: AlertTriangle, href: "incidents", badge: "2" },
  { label: "Social Command", icon: Radio, href: "social" },
  { label: "Reports", icon: BarChart3, href: "reports" },
] as const;

export function NightOpsSidebar({ venueSlug }: { venueSlug: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<Record<string, boolean>>({ "Floor & Tables": true, Staff: true });
  const base = `/v/${venueSlug}`;
  return <aside className="h-full w-full overflow-y-auto border-r border-white/10 bg-[#080a0a] p-3 text-zinc-400">
    <div className="mb-4 rounded-xl border border-white/10 bg-white/[.025] p-3"><p className="text-[10px] tracking-[.2em] text-zinc-600">ACTIVE COMMAND</p><p className="mt-2 text-sm text-zinc-200">All Venues · Group</p><p className="mt-2 text-[10px] text-emerald-300">● LIVE · 3 VENUES OPEN</p></div>
    <nav className="space-y-1">
      {sections.map((section) => {
        const Icon = section.icon;
        const hasChildren = "children" in section;
        const isOpen = open[section.label];
        const active = "href" in section && pathname === `${base}/${section.href}`;
        return <div key={section.label}>
          {hasChildren ? <button onClick={() => setOpen((s) => ({...s,[section.label]:!s[section.label]}))} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-white/[.035] hover:text-white"><Icon size={15}/><span className="flex-1">{section.label}</span>{isOpen?<ChevronDown size={14}/>:<ChevronRight size={14}/>}</button>
          : <Link href={`${base}/${section.href}`} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${active?"bg-emerald-400/10 text-emerald-300":"hover:bg-white/[.035] hover:text-white"}`}><Icon size={15}/><span className="flex-1">{section.label}</span>{"badge" in section && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">{section.badge}</span>}</Link>}
          {hasChildren && isOpen && <div className="ml-6 border-l border-white/8 pl-2">{section.children.map(([label,href]) => <Link key={href} href={`${base}/${href}`} className={`block rounded-md px-3 py-2 text-xs ${pathname===`${base}/${href}`?"bg-white/[.05] text-emerald-300":"text-zinc-500 hover:text-white"}`}>{label}</Link>)}</div>}
        </div>
      })}
    </nav>
  </aside>;
}
