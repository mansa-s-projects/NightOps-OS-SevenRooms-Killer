"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExpandableNavGroup } from "./ExpandableNavGroup";
import { staffNavChildren } from "./StaffSubNav";
import { floorNavChildren } from "./FloorSubNav";
import { getVenueBrand } from "@/lib/venue-branding";
import { useSidebar } from "@/lib/hooks/useSidebar";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { useUserIdentity, getDisplayName, getInitials, getRoleLabel } from "@/lib/hooks/useUserIdentity";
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
  const supabase = useSupabaseClient();
  const brand = getVenueBrand(venueSlug);
  const replaceVenueSlug = (href: string) => href.replace("[venueSlug]", venueSlug);

  // Venues the current user is allowed to switch to (venue access is enforced
  // server-side too; this simply stops routing to unauthorized venues).
  const [allowedVenues, setAllowedVenues] = useState<string[]>([]);
  const { identity, refresh: refreshIdentity } = useUserIdentity(venueSlug);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/venues");
        if (!res.ok) return;
        const json = await res.json();
        const slugs: string[] = (json.venues || []).map((v: any) => v.slug);
        const allowed: string[] = [];
        await Promise.all(
          slugs.map(async (slug: string) => {
            try {
              const r = await fetch(`/api/auth/venue-access?slug=${encodeURIComponent(slug)}`);
              const j = await r.json();
              if (j.authorized === true) allowed.push(slug);
            } catch {
              /* authorized default false */
            }
          })
        );
        if (!cancelled) {
          setAllowedVenues(allowed.length > 0 ? allowed.filter((s) => s !== venueSlug) : []);
        }
      } catch {
        /* fall through to current-venue-only */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [venueSlug]);

  // Seed the profile edit form whenever identity refreshes
  useEffect(() => {
    if (identity.profile) {
      const timer = window.setTimeout(() => {
        setProfileName(identity.profile?.full_name || "");
        setProfilePhone(identity.profile?.phone || "");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [identity]);

  const handleEditProfileSave = async () => {
    if (!profileName.trim()) {
      setProfileMsg("Name cannot be empty");
      return;
    }
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: profileName.trim(), phone: profilePhone.trim() || null }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Failed to update profile");
      setProfileMsg("Profile updated");
      await refreshIdentity();
      window.setTimeout(() => {
        setEditProfileOpen(false);
        setProfileMsg(null);
      }, 900);
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
      // Purge venue-scoped client state so no stale identity survives.
      ["floor-editor-latest", "sidebar-collapsed"].forEach((k) => localStorage.removeItem(k));
    } catch {
      /* proceed to redirect regardless */
    }
    router.push("/auth/login");
    router.refresh();
  };

  const venueOptions = Array.from(new Set([venueSlug, ...allowedVenues]));
  const displayName = getDisplayName(identity);
  const displayRole = getRoleLabel(identity);
  const initials = getInitials(displayName);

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
          {venueOptions.map((slug) => {
            const b = getVenueBrand(slug);
            return (
              <option key={slug} value={slug}>
                {b?.name || slug}
              </option>
            );
          })}
        </select>
        <div className="sb-live">
          <i /> LIVE · {brand?.name} OPEN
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
        <button
          className="sb-foot-user"
          onClick={() => setAccountMenuOpen((v) => !v)}
          aria-label="Account menu"
          aria-expanded={accountMenuOpen}
        >
          <div className="sb-avatar">{initials}</div>
          {!collapsed && (
            <div className="sb-foot-text">
              <span className="sb-foot-name">{displayName}</span>
              <span className="sb-foot-role">
                {identity.isDevBypass ? (
                  <em className="sb-dev-badge" title="Development bypass active">DEV</em>
                ) : null}
                <span className="sb-foot-role-text">{displayRole}</span>
              </span>
            </div>
          )}
        </button>
        {!collapsed && (
          <button
            className="sb-foot-menu"
            aria-label="Account options"
            onClick={() => setAccountMenuOpen((v) => !v)}
          >
            •••
          </button>
        )}

        {accountMenuOpen && (
          <>
            <div className="sb-menu-backdrop" onClick={() => setAccountMenuOpen(false)} />
            <div className="sb-account-menu" role="menu">
              <div className="sb-account-header">
                <strong>{displayName}</strong>
                <span>{identity.profile?.email || identity.user?.email || "—"}</span>
                {identity.isDevBypass && (
                  <em className="sb-dev-badge">Development Bypass</em>
                )}
              </div>
              <button
                role="menuitem"
                onClick={() => {
                  setProfileName(identity.profile?.full_name || "");
                  setProfilePhone(identity.profile?.phone || "");
                  setProfileMsg(null);
                  setEditProfileOpen(true);
                  setAccountMenuOpen(false);
                }}
              >
                ✎ Edit Profile
              </button>
              <a
                role="menuitem"
                href="/auth/reset-password"
                onClick={() => setAccountMenuOpen(false)}
              >
                🔑 Change Password
              </a>
              <button
                role="menuitem"
                onClick={() => setAccountMenuOpen(false)}
                title={identity.isPlatformOwner ? "Platform administrator" : undefined}
              >
                🛡 My Permissions: {displayRole}
              </button>
              <div className="sb-account-sep" />
              <button
                role="menuitem"
                className="sb-account-signout"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                {isSigningOut ? "Signing out…" : "⏻ Sign Out"}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Edit Profile modal */}
      {editProfileOpen && (
        <div className="sb-modal-backdrop" onClick={() => !profileSaving && setEditProfileOpen(false)}>
          <div className="sb-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h4>Edit Profile</h4>
            <label>
              Full name
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Your full name"
                disabled={profileSaving}
              />
            </label>
            <label>
              Phone
              <input
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="+971 …"
                disabled={profileSaving}
              />
            </label>
            <p className="sb-modal-msg">{profileMsg}</p>
            <div className="sb-modal-actions">
              <button type="button" onClick={() => setEditProfileOpen(false)} disabled={profileSaving}>
                Cancel
              </button>
              <button type="button" className="sb-primary" onClick={handleEditProfileSave} disabled={profileSaving}>
                {profileSaving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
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