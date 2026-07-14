"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { VenueKey } from "@/lib/types";
import { ExpandableNavGroup } from "./ExpandableNavGroup";
import { staffNavChildren } from "./StaffSubNav";
import { floorNavChildren } from "./FloorSubNav";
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
        .main-nav {
          display: flex;
          flex-direction: column;
          gap: 0;
          padding: 8px 0;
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
      `}</style>
    </aside>
  );
}
