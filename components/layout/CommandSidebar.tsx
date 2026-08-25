"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExpandableNavGroup } from "./ExpandableNavGroup";
import { staffNavChildren } from "./StaffSubNav";
import { floorNavChildren } from "./FloorSubNav";
import { getVenueBrand } from "@/lib/venue-branding";
import { useSidebar } from "@/lib/hooks/useSidebar";
import type { NavChild } from "./types";

interface NavItem {
  id: string;
  label: string;
  icon: string;
  href?: string;
  children?: NavChild[];
  badge?: string | number;
  badgeClass?: string;
}

const mainNav: NavItem[] = [
  { id: "command", label: "Command", icon: "⌁", href: "/v/[venueSlug]/command" },
  { id: "calendar", label: "Calendar", icon: "□", href: "/v/[venueSlug]/calendar" },
  { id: "reservations", label: "Reservations", icon: "◇", href: "/v/[venueSlug]/reservations" },
  {
    id: "floor",
    label: "Floor & Tables",
    icon: "▦",
    children: floorNavChildren.map((child) => ({
      ...child,
      href: child.href.replace("[venueSlug]", "[venueSlug]"),
    })),
  },
  { id: "guests", label: "Guest Intelligence", icon: "◉", href: "/v/[venueSlug]/guests" },
  {
    id: "staff",
    label: "Staff",
    icon: "♙",
    children: staffNavChildren.map((child) => ({
      ...child,
      href: child.href.replace("[venueSlug]", "[venueSlug]"),
    })),
  },
  { id: "promoters", label: "Promoters", icon: "↗", href: "/v/[venueSlug]/promoters" },
  { id: "approvals", label: "Approvals", icon: "✓", href: "/v/[venueSlug]/approvals", badge: 0 },
  { id: "incidents", label: "Incidents", icon: "△", href: "/v/[venueSlug]/incidents", badge: 0, badgeClass: "danger" },
  { id: "social", label: "Social Command", icon: "◎", href: "/v/[venueSlug]/social" },
  { id: "show-command", label: "Show Command", icon: "🎭", href: "/v/[venueSlug]/show-command" },
  { id: "reports", label: "Reports", icon: "▥", href: "/v/[venueSlug]/reports" },
  { id: "white-label", label: "White Label", icon: "✦", href: "/v/[venueSlug]/white-label" },
];

function getRouteMatch(pathname: string, venue: string, item: NavItem): "active" | "parent" | "" {
  const base = `/v/${venue}`;
  if (item.href) {
    const resolved = item.href.replace("[venueSlug]", venue);
    if (pathname === resolved || pathname.startsWith(resolved + "/")) {
      if (item.children && item.children.length > 0) return "parent";
      return "active";
    }
  }
  if (item.children) {
    for (const child of item.children) {
      const childHref = child.href.replace("[venueSlug]", venue);
      if (pathname === childHref || pathname.startsWith(childHref + "/")) return "parent";
    }
  }
  return "";
}

export function CommandSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, mobileOpen, toggleCollapse, closeMobile, venueSlug } = useSidebar();
  const brand = getVenueBrand(venueSlug);
  const replaceVenueSlug = (href: string) => href.replace("[venueSlug]", venueSlug);

  const sidebarContent = (
    <>
      <div className="sb-header">
        <Link href={`/v/${venueSlug}`} className="sb-brand" onClick={closeMobile}>
          <img src={brand.logo} alt={brand.fullName} className="sb-logo" />
          {!collapsed && (
            <div className="sb-brand-text">
              <span className="sb-brand-name" style={{ color: brand.accent }}>{brand.name}</span>
              <span className="sb-brand-sub">{brand.subtitle}</span>
            </div>
          )}
        </Link>
      </div>

      <div className="sb-venue">
        <span className="sb-eyebrow">ACTIVE COMMAND</span>
        <select
          value={venueSlug}
          onChange={(e) => {
            const nextVenue = e.target.value;
            const parts = pathname.split("/");
            if (parts[1] === "v" && parts[2] === venueSlug) {
              parts[2] = nextVenue;
              router.push(parts.join("/"));
            } else {
              router.push(`/v/${nextVenue}/command`);
            }
          }}
          aria-label="Select venue"
          className="sb-venue-select"
        >
          <option value="ora">ORA Club Dubai</option>
          <option value="avenue">Avenue Club Dubai</option>
          <option value="black-tape">Black Tape Dubai</option>
        </select>
        <div className="sb-live">
          <i /> LIVE · ORA OPEN
        </div>
      </div>

      <nav className="sb-nav">
        {mainNav.map((item) => {
          if (item.children) {
            const navChildren = item.children.map((child) => ({
              ...child,
              href: replaceVenueSlug(child.href),
            }));
            const match = getRouteMatch(pathname, venueSlug, item);
            return (
              <ExpandableNavGroup
                key={item.id}
                id={item.id}
                label={item.label}
                icon={item.icon}
                children={navChildren}
                active={match === "parent"}
                persistCollapsed
                collapsed={collapsed}
              />
            );
          }

          const itemPathname = replaceVenueSlug(item.href || "");
          const match = getRouteMatch(pathname, venueSlug, item);
          const isActive = match === "active";

          return (
            <Link
              key={item.id}
              href={itemPathname}
              className={`sb-nav-item ${isActive ? "active" : ""}`}
              onClick={closeMobile}
              title={collapsed ? item.label : undefined}
            >
              <span className="sb-nav-icon">{item.icon}</span>
              {!collapsed && (
                <>
                  <span className="sb-nav-label">{item.label}</span>
                  {item.badge !== undefined && (
                    <em className={`sb-nav-badge ${item.badgeClass || ""}`}>{item.badge}</em>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      <button className="sb-collapse" onClick={toggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
        <span className={`sb-collapse-icon ${collapsed ? "flipped" : ""}`}>◀</span>
        {!collapsed && <span>Collapse sidebar</span>}
      </button>

      <div className="sb-foot">
        <div className="sb-avatar">MM</div>
        {!collapsed && (
          <div className="sb-foot-text">
            <span className="sb-foot-name">Mansa Musa</span>
            <span className="sb-foot-role">Group Supervisor</span>
          </div>
        )}
        {!collapsed && <button className="sb-foot-menu">•••</button>}
      </div>
    </>
  );

  return (
    <>
      <div
        className={`sb-overlay ${mobileOpen ? "visible" : ""}`}
        onClick={closeMobile}
      />
      <aside className={`sb-shell ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
        {sidebarContent}
      </aside>
    </>
  );
}