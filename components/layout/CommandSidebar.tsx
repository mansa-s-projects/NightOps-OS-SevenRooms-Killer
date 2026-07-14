"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { VenueKey } from "@/lib/types";
import { ExpandableNavGroup } from "./ExpandableNavGroup";
import { staffNavChildren } from "./StaffSubNav";
import type { NavChild } from "./types";

interface CommandSidebarProps {
  venue: VenueKey;
  onVenueChange: (venue: VenueKey) => void;
  active: string;
  onNavChange: (nav: string) => void;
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
  { id: "floor", label: "Floor & Tables", icon: "▦", href: "/v/[venueSlug]/floor" },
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
  onVenueChange,
  active,
  onNavChange,
}: CommandSidebarProps) {
  const pathname = usePathname();

  const replaceVenueSlug = (href: string) => href.replace("[venueSlug]", venue);

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">N</span>
        <div>
          <b>NIGHTOPS</b>
          <small>GROUP INTELLIGENCE</small>
        </div>
      </div>

      <div className="venue-picker">
        <span className="eyebrow">ACTIVE COMMAND</span>
        <select
          value={venue}
          onChange={(e) => onVenueChange(e.target.value as VenueKey)}
          aria-label="Select venue"
        >
          <option value="group">All Venues · Group</option>
          <option value="ora">ORA Club Dubai</option>
          <option value="avenue">Avenue Club</option>
          <option value="tape">Black Tape</option>
        </select>
        <div className="live">
          <i /> LIVE · 3 VENUES OPEN
        </div>
      </div>

      <nav className="main-nav">
        {mainNav.map((item) => {
          if (item.children) {
            // Render expandable group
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
                active={active === item.id}
                persistCollapsed
              />
            );
          } else {
            // Render regular nav item
            const itemPathname = replaceVenueSlug(item.href || "");
            const isActive = pathname.startsWith(itemPathname) || active === item.id;
            return (
              <Link
                key={item.id}
                href={itemPathname}
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => onNavChange(item.id)}
              >
                <span className="icon">{item.icon}</span>
                <span className="label">{item.label}</span>
                {item.badge && (
                  <em className={item.badgeClass}>{item.badge}</em>
                )}
              </Link>
            );
          }
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="avatar">MM</div>
        <div>
          <b>Mansa Musa</b>
          <small>Group Supervisor</small>
        </div>
        <button>•••</button>
      </div>

      <style jsx>{`
        .sidebar {
          display: flex;
          flex-direction: column;
          height: 100vh;
          background: #0a0a0a;
          border-right: 1px solid #2a2a2a;
          width: 240px;
          overflow-y: auto;
          position: sticky;
          top: 0;
          z-index: 40;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          border-bottom: 1px solid #2a2a2a;
        }

        .brand-mark {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          background: #d4a94d;
          color: #0a0a0a;
          border-radius: 4px;
          font-weight: 700;
          font-size: 16px;
        }

        .brand div {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .brand b {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.5px;
          color: #fff;
        }

        .brand small {
          font-size: 10px;
          font-weight: 400;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .venue-picker {
          padding: 12px 16px;
          border-bottom: 1px solid #2a2a2a;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .venue-picker .eyebrow {
          font-size: 10px;
          font-weight: 600;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .venue-picker select {
          padding: 6px 8px;
          background: #1a1a1a;
          border: 1px solid #333;
          border-radius: 4px;
          color: #d4a94d;
          font-size: 12px;
          font-weight: 500;
        }

        .venue-picker select:focus {
          outline: none;
          border-color: #d4a94d;
          background: #0a0a0a;
        }

        .venue-picker .live {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: #57c98a;
          font-weight: 600;
        }

        .venue-picker .live i {
          display: inline-block;
          width: 6px;
          height: 6px;
          background: #57c98a;
          border-radius: 50%;
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        .main-nav {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0;
          padding: 8px 0;
          overflow-y: auto;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          color: #788080;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          transition: all 0.2s ease;
          text-transform: capitalize;
        }

        .nav-item:hover {
          color: #a0b0b0;
          background: rgba(212, 169, 77, 0.05);
        }

        .nav-item.active {
          color: #d4a94d;
          background: rgba(212, 169, 77, 0.1);
        }

        .nav-item .icon {
          flex-shrink: 0;
          font-size: 14px;
        }

        .nav-item .label {
          flex: 1;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .nav-item em {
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
        }

        .nav-item em.danger {
          background: #ef4444;
          color: #fff;
        }

        .sidebar-foot {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-top: 1px solid #2a2a2a;
          margin-top: auto;
        }

        .sidebar-foot .avatar {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          background: #d4a94d;
          color: #0a0a0a;
          border-radius: 4px;
          font-weight: 700;
          font-size: 12px;
          flex-shrink: 0;
        }

        .sidebar-foot div {
          flex: 1;
        }

        .sidebar-foot b {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: #fff;
        }

        .sidebar-foot small {
          display: block;
          font-size: 10px;
          color: #6b7280;
          margin-top: 2px;
        }

        .sidebar-foot button {
          padding: 4px 8px;
          background: transparent;
          border: none;
          color: #6b7280;
          cursor: pointer;
          font-size: 14px;
          transition: color 0.2s;
        }

        .sidebar-foot button:hover {
          color: #d4a94d;
        }
      `}</style>
    </aside>
  );
}
