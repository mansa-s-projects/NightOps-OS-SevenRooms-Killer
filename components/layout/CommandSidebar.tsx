"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExpandableNavGroup } from "./ExpandableNavGroup";
import { staffNavChildren } from "./StaffSubNav";
import { floorNavChildren } from "./FloorSubNav";
import type { NavChild } from "./types";

const VENUE_BRANDING: Record<string, {
  name: string;
  subtitle: string;
  logo: string;
  accent: string;
}> = {
  ora: {
    name: "ORA",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/ora.webp.png",
    accent: "#d9ad61",
  },
  avenue: {
    name: "AVENUE",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/avenue.webp.png",
    accent: "#d64949",
  },
  "black-tape": {
    name: "BLACK TAPE",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/tape.webp.png",
    accent: "#c9cbd0",
  },
};

interface CommandSidebarProps {
  venue: string;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onMobileClose: () => void;
}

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
  { id: "approvals", label: "Approvals", icon: "✓", href: "/v/[venueSlug]/approvals", badge: 7 },
  { id: "incidents", label: "Incidents", icon: "△", href: "/v/[venueSlug]/incidents", badge: 2, badgeClass: "danger" },
  { id: "social", label: "Social Command", icon: "◎", href: "/v/[venueSlug]/social" },
  { id: "reports", label: "Reports", icon: "▥", href: "/v/[venueSlug]/reports" },
  { id: "white-label", label: "White Label", icon: "✦", href: "/v/[venueSlug]/settings" },
];

export function CommandSidebar({
  venue,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onMobileClose,
}: CommandSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const brand = VENUE_BRANDING[venue] || VENUE_BRANDING.ora;

  const replaceVenueSlug = (href: string) => href.replace("[venueSlug]", venue);

  const handleVenueChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "ora") {
      router.push("/v/ora");
    }
    // avenue/black-tape are disabled — do nothing
  };

  const isCurrent = (href: string) => {
    const resolved = replaceVenueSlug(href);
    return pathname.startsWith(resolved) || pathname === resolved;
  };

  const sidebarContent = (
    <>
      {/* Brand */}
      <Link href="/v/ora" className="sidebar-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brand.logo}
          alt="ORA Club Dubai"
          className="sidebar-logo"
        />
        {!collapsed && (
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-name" style={{ color: brand.accent }}>{brand.name}</span>
            <span className="sidebar-brand-sub">{brand.subtitle}</span>
          </div>
        )}
      </Link>

      {/* Venue Dropdown */}
      <div className="sidebar-venue-section">
        <span className="sidebar-eyebrow">ACTIVE COMMAND</span>
        <select
          value={venue}
          onChange={handleVenueChange}
          aria-label="Select venue"
          className="sidebar-venue-select"
        >
          <option value="ora">ORA Club Dubai</option>
          <option value="avenue" disabled>Avenue Club — Coming soon</option>
          <option value="black-tape" disabled>Black Tape — Coming soon</option>
        </select>
        <div className="sidebar-live">
          <i /> LIVE · ORA OPEN
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="sidebar-nav">
        {mainNav.map((item) => {
          if (item.children) {
            const navChildren = item.children.map((child) => ({
              ...child,
              href: replaceVenueSlug(child.href),
            }));
            return (
              <ExpandableNavGroup
                key={item.id}
                id={item.id}
                label={item.label}
                icon={item.icon}
                children={navChildren}
                active={pathname.startsWith(`/v/${venue}/${item.id}`)}
                persistCollapsed
                collapsed={collapsed}
              />
            );
          } else {
            const itemPathname = replaceVenueSlug(item.href || "");
            const isActive = pathname.startsWith(itemPathname) || pathname === itemPathname;
            return (
              <Link
                key={item.id}
                href={itemPathname}
                className={`sidebar-nav-item ${isActive ? "active" : ""}`}
                onClick={collapsed ? undefined : onMobileClose}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                {!collapsed && (
                  <>
                    <span className="sidebar-nav-label">{item.label}</span>
                    {item.badge && (
                      <em className={item.badgeClass || ""}>{item.badge}</em>
                    )}
                  </>
                )}
              </Link>
            );
          }
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        className="sidebar-collapse-btn"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <span className={`sidebar-collapse-icon ${collapsed ? "flipped" : ""}`}>◀</span>
        {!collapsed && <span>Collapse sidebar</span>}
      </button>

      {/* User foot */}
      <div className="sidebar-foot">
        <div className="sidebar-avatar">MM</div>
        {!collapsed && (
          <div className="sidebar-foot-text">
            <span className="sidebar-foot-name">Mansa Musa</span>
            <span className="sidebar-foot-role">Group Supervisor</span>
          </div>
        )}
        {!collapsed && <button className="sidebar-foot-menu">•••</button>}
      </div>
    </>
  );

  return (
    <>
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
        {collapsed && (
          <button
            className="sidebar-expand-overlay"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
          />
        )}
        {sidebarContent}
      </aside>

      <style jsx global>{`
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          width: 240px;
          height: 100vh;
          background: linear-gradient(180deg, #0a0b0d, #08090a);
          border-right: 1px solid rgba(255,255,255,0.06);
          display: flex;
          flex-direction: column;
          z-index: 80;
          transition: width 0.25s ease, transform 0.25s ease;
          overflow-y: auto;
          overflow-x: hidden;
        }
        .sidebar.collapsed {
          width: 64px;
        }
        .sidebar::-webkit-scrollbar { width: 0; }

        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 18px 14px;
          text-decoration: none;
          border-bottom: 1px solid rgba(255,255,255,0.05);
          min-height: 60px;
        }
        .sidebar-logo {
          width: 36px;
          height: 36px;
          object-fit: contain;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .sidebar-brand-text {
          display: flex;
          flex-direction: column;
          gap: 1px;
          overflow: hidden;
        }
        .sidebar-brand-name {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.3px;
          line-height: 1.1;
          white-space: nowrap;
        }
        .sidebar-brand-sub {
          font-size: 9px;
          color: #5d6463;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          font-weight: 500;
          white-space: nowrap;
        }

        .sidebar-venue-section {
          padding: 14px 14px 10px;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .sidebar-eyebrow {
          font-size: 8px;
          letter-spacing: 1px;
          color: #5d6463;
          text-transform: uppercase;
          font-weight: 600;
          display: block;
          margin-bottom: 6px;
        }
        .sidebar-venue-select {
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
        .sidebar-venue-select option:disabled {
          color: #555;
        }
        .sidebar-live {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
          font-size: 9px;
          color: #57c98a;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
        .sidebar-live i {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #57c98a;
          box-shadow: 0 0 6px rgba(87,201,138,0.5);
        }

        .sidebar-nav {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0;
          padding: 6px 0;
          overflow-y: auto;
        }
        .sidebar-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 14px;
          color: #788080;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .sidebar-nav-item:hover {
          color: #a0b0b0;
          background: rgba(212, 169, 77, 0.05);
        }
        .sidebar-nav-item.active {
          color: #d4a94d;
          background: rgba(212, 169, 77, 0.1);
        }
        .sidebar-nav-icon {
          flex-shrink: 0;
          font-size: 15px;
          width: 20px;
          text-align: center;
        }
        .sidebar-nav-label {
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
        .sidebar-nav-item em {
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
        .sidebar-nav-item em.danger {
          background: #ef4444;
          color: #fff;
        }

        .sidebar-collapse-btn {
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
        .sidebar-collapse-btn:hover {
          color: #a0b0b0;
        }
        .sidebar-collapse-icon {
          font-size: 10px;
          transition: transform 0.25s ease;
          flex-shrink: 0;
        }
        .sidebar-collapse-icon.flipped {
          transform: rotate(180deg);
        }

        .sidebar-foot {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border-top: 1px solid rgba(255,255,255,0.05);
        }
        .sidebar-avatar {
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
        .sidebar-foot-text {
          display: flex;
          flex-direction: column;
          gap: 1px;
          overflow: hidden;
          flex: 1;
        }
        .sidebar-foot-name {
          font-size: 12px;
          font-weight: 600;
          color: #ccc;
          white-space: nowrap;
        }
        .sidebar-foot-role {
          font-size: 9px;
          color: #5d6463;
          white-space: nowrap;
        }
        .sidebar-foot-menu {
          background: transparent;
          border: none;
          color: #5d6463;
          font-size: 14px;
          cursor: pointer;
          padding: 4px;
          flex-shrink: 0;
        }
        .sidebar-foot-menu:hover {
          color: #a0b0b0;
        }

        .sidebar.expand-on-hover {
          cursor: pointer;
        }
        .sidebar-expand-overlay {
          display: none;
        }

        /* Mobile */
        @media (max-width: 768px) {
          .sidebar {
            transform: translateX(-100%);
            width: 280px !important;
          }
          .sidebar.mobile-open {
            transform: translateX(0);
          }
          .sidebar-collapse-btn {
            display: none;
          }
        }
      `}</style>
    </>
  );
}