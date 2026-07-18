"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

/**
 * Precise route matching for sidebar active states.
 * Returns "active" | "parent" | "".
 */
function getRouteMatch(pathname: string, venue: string, item: NavItem): "active" | "parent" | "" {
  const base = `/v/${venue}`;

  // Leaf item
  if (item.href) {
    const resolved = item.href.replace("[venueSlug]", venue);
    // Exact match or sub-route match for the item's own path
    if (pathname === resolved || pathname.startsWith(resolved + "/")) {
      // For items with children (staff, floor), exact or sub-routes → parent
      if (item.children && item.children.length > 0) {
        return "parent";
      }
      return "active";
    }
  }

  // Check if any child is active (for expandable nav)
  if (item.children) {
    for (const child of item.children) {
      const childHref = child.href.replace("[venueSlug]", venue);
      if (pathname === childHref || pathname.startsWith(childHref + "/")) {
        return "parent";
      }
    }
  }

  return "";
}

export function CommandSidebar() {
  const pathname = usePathname();
  const { collapsed, mobileOpen, toggleCollapse, closeMobile, venueSlug } = useSidebar();
  const brand = getVenueBrand(venueSlug);

  const replaceVenueSlug = (href: string) => href.replace("[venueSlug]", venueSlug);

  const sidebarContent = (
    <>
      {/* Fixed: Branding */}
      <div className="sb-header">
        <Link href={`/v/${venueSlug}`} className="sb-brand" onClick={closeMobile}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.logo} alt={brand.fullName} className="sb-logo" />
          {!collapsed && (
            <div className="sb-brand-text">
              <span className="sb-brand-name" style={{ color: brand.accent }}>{brand.name}</span>
              <span className="sb-brand-sub">{brand.subtitle}</span>
            </div>
          )}
        </Link>
      </div>

      {/* Fixed: Venue context */}
      <div className="sb-venue">
        <span className="sb-eyebrow">ACTIVE COMMAND</span>
        <select
          value={venueSlug}
          onChange={() => {}}
          aria-label="Select venue"
          className="sb-venue-select"
        >
          <option value="ora">ORA Club Dubai</option>
          <option value="avenue" disabled>Avenue Club — Coming soon</option>
          <option value="black-tape" disabled>Black Tape — Coming soon</option>
        </select>
        <div className="sb-live">
          <i /> LIVE · ORA OPEN
        </div>
      </div>

      {/* Scrollable: Navigation */}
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
            >
              <span className="sb-nav-icon">{item.icon}</span>
              {!collapsed && (
                <>
                  <span className="sb-nav-label">{item.label}</span>
                  {item.badge !== undefined && (
                    <em className={item.badgeClass || ""}>{item.badge}</em>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Fixed: Collapse toggle */}
      <button
        className="sb-collapse"
        onClick={toggleCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <span className={`sb-collapse-icon ${collapsed ? "flipped" : ""}`}>◀</span>
        {!collapsed && <span>Collapse sidebar</span>}
      </button>

      {/* Fixed: User foot */}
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
      <aside className={`sb ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="sb-backdrop" onClick={closeMobile} />
      )}

      <style jsx global>{`
        /* ========== SIDEBAR CONTAINER ========== */
        .sb {
          position: fixed;
          top: 0;
          left: 0;
          width: 240px;
          height: 100vh;
          background: linear-gradient(180deg, #0a0b0d 0%, #08090a 100%);
          border-right: 1px solid rgba(255,255,255,0.06);
          display: flex;
          flex-direction: column;
          z-index: 80;
          transition: width 0.25s ease, transform 0.25s ease;
          overflow: hidden;
        }
        .sb.collapsed { width: 60px; }
        .sb::-webkit-scrollbar { width: 0; }

        /* ========== HEADER: Branding ========== */
        .sb-header {
          flex-shrink: 0;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .sb-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 16px 14px;
          text-decoration: none;
          min-height: 56px;
        }
        .sb-logo {
          width: 34px;
          height: 34px;
          object-fit: contain;
          flex-shrink: 0;
          border-radius: 50%;
        }
        .sb-brand-text {
          display: flex;
          flex-direction: column;
          gap: 1px;
          overflow: hidden;
        }
        .sb-brand-name {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.3px;
          line-height: 1.1;
          white-space: nowrap;
        }
        .sb-brand-sub {
          font-size: 9px;
          color: #5d6463;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          font-weight: 500;
          white-space: nowrap;
        }

        /* ========== VENUE CONTEXT ========== */
        .sb-venue {
          flex-shrink: 0;
          padding: 12px 14px 10px;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .sb-eyebrow {
          font-size: 8px;
          letter-spacing: 1px;
          color: #5d6463;
          text-transform: uppercase;
          font-weight: 600;
          display: block;
          margin-bottom: 6px;
        }
        .sb-venue-select {
          width: 100%;
          padding: 8px 10px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 6px;
          color: #ccc;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          outline: none;
          appearance: auto;
        }
        .sb-venue-select option:disabled { color: #555; }
        .sb-live {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
          font-size: 9px;
          color: #57c98a;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
        .sb-live i {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #57c98a;
          box-shadow: 0 0 6px rgba(87,201,138,0.5);
        }

        /* ========== SCROLLABLE NAV ========== */
        .sb-nav {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          display: flex;
          flex-direction: column;
          gap: 0;
          padding: 4px 0;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.08) transparent;
        }
        .sb-nav::-webkit-scrollbar { width: 3px; }
        .sb-nav::-webkit-scrollbar-track { background: transparent; }
        .sb-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 3px; }

        .sb-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 7px 14px;
          color: #788080;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          transition: all 0.15s ease;
          white-space: nowrap;
          flex-shrink: 0;
          min-height: 34px;
        }
        .sb-nav-item:hover {
          color: #a0b0b0;
          background: rgba(212, 169, 77, 0.05);
        }
        .sb-nav-item.active {
          color: #d4a94d;
          background: rgba(212, 169, 77, 0.1);
        }
        .sb-nav-icon {
          flex-shrink: 0;
          font-size: 15px;
          width: 20px;
          text-align: center;
        }
        .sb-nav-label {
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
        .sb-nav-item em {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 18px;
          padding: 0 4px;
          background: #d4a94d;
          color: #0a0a0a;
          border-radius: 2px;
          font-size: 10px;
          font-weight: 600;
          font-style: normal;
          flex-shrink: 0;
          margin-left: auto;
        }
        .sb-nav-item em.danger {
          background: #ef4444;
          color: #fff;
        }

        /* ========== COLLAPSE BUTTON ========== */
        .sb-collapse {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          background: transparent;
          border: none;
          border-top: 1px solid rgba(255,255,255,0.05);
          color: #5d6463;
          font-size: 11px;
          cursor: pointer;
          transition: color 0.2s;
          min-height: 44px;
        }
        .sb-collapse:hover { color: #a0b0b0; }
        .sb-collapse-icon {
          font-size: 10px;
          transition: transform 0.25s ease;
          flex-shrink: 0;
        }
        .sb-collapse-icon.flipped { transform: rotate(180deg); }

        /* ========== USER FOOT ========== */
        .sb-foot {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border-top: 1px solid rgba(255,255,255,0.05);
        }
        .sb-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, #d9ad61, #b8862d);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          color: #0a0b0d;
          flex-shrink: 0;
        }
        .sb-foot-text {
          display: flex;
          flex-direction: column;
          gap: 1px;
          overflow: hidden;
          flex: 1;
        }
        .sb-foot-name {
          font-size: 12px;
          font-weight: 600;
          color: #ccc;
          white-space: nowrap;
        }
        .sb-foot-role {
          font-size: 9px;
          color: #5d6463;
          white-space: nowrap;
        }
        .sb-foot-menu {
          background: transparent;
          border: none;
          color: #5d6463;
          font-size: 14px;
          cursor: pointer;
          padding: 4px;
          flex-shrink: 0;
        }
        .sb-foot-menu:hover { color: #a0b0b0; }

        /* ========== BACKDROP ========== */
        .sb-backdrop {
          display: none;
        }

        /* ========== MAIN CONTENT ========== */
        .dash-shell {
          display: flex;
          min-height: 100vh;
          background: #060708;
          color: #e0e0e0;
        }
        .dash-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          margin-left: 240px;
          transition: margin-left 0.25s ease;
          min-height: 100vh;
          overflow: auto;
        }
        .dash-main.collapsed {
          margin-left: 60px;
        }

        /* ========== MOBILE ========== */
        @media (max-width: 768px) {
          .sb { transform: translateX(-100%); width: 280px !important; }
          .sb.mobile-open { transform: translateX(0); }
          .sb.collapsed { width: 280px !important; }
          .sb.collapsed .sb-brand-text,
          .sb.collapsed .sb-nav-label,
          .sb.collapsed .sb-nav-item em,
          .sb.collapsed .sb-eyebrow,
          .sb.collapsed .sb-venue-select,
          .sb.collapsed .sb-live,
          .sb.collapsed .sb-foot-text,
          .sb.collapsed .sb-foot-menu,
          .sb.collapsed .sb-collapse span { display: flex !important; }
          .sb.collapsed .sb-collapse { display: flex !important; }
          .sb-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.6);
            z-index: 75;
          }
          .dash-main { margin-left: 0 !important; }
          .dash-main.collapsed { margin-left: 0 !important; }
          .dash-mobile-btn {
            display: flex !important;
            flex-direction: column;
            gap: 4px;
            position: fixed;
            top: 14px;
            left: 14px;
            z-index: 100;
            background: rgba(10,11,13,0.9);
            border: 1px solid #333;
            border-radius: 8px;
            padding: 10px;
            cursor: pointer;
          }
          .dash-mobile-btn span {
            display: block;
            width: 20px;
            height: 2px;
            background: #788080;
            border-radius: 2px;
          }
        }

        @media (min-width: 769px) {
          .dash-mobile-btn { display: none; }
        }
      `}</style>
    </>
  );
}
