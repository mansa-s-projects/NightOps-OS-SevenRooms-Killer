"use client";

import { useEffect, useState, useCallback } from "react";

export interface CurrentUserIdentity {
  authenticated: boolean;
  isDevBypass: boolean;
  user: { id: string; email: string } | null;
  profile: {
    full_name: string | null;
    email: string;
    phone: string | null;
    avatar_url: string | null;
  } | null;
  isPlatformOwner: boolean;
  venueRole: string | null;
  venueRoleKey: string | null;
  orgRole: string | null;
  orgRoleKey: string | null;
  venueSlugs: string[];
}

const EMPTY: CurrentUserIdentity = {
  authenticated: false,
  isDevBypass: false,
  user: null,
  profile: null,
  isPlatformOwner: false,
  venueRole: null,
  venueRoleKey: null,
  orgRole: null,
  orgRoleKey: null,
  venueSlugs: [],
};

/**
 * Loads the current user's dynamic identity from /api/auth/me.
 * Re-fetches when the active venue changes so the sidebar role label
 * reflects the venue-scoped membership.
 */
export function useUserIdentity(venueSlug?: string) {
  const [identity, setIdentity] = useState<CurrentUserIdentity>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = venueSlug ? `?venueSlug=${encodeURIComponent(venueSlug)}` : "";
      const res = await fetch(`/api/auth/me${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Identity request failed (${res.status})`);
      const json = await res.json();
      setIdentity(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load identity");
      setIdentity(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [venueSlug]);

  useEffect(() => {
    // Defer so state is not set synchronously inside the effect body.
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  return { identity, loading, error, refresh };
}

/** Stable display name fallbacks for the account panel. */
export function getDisplayName(identity: CurrentUserIdentity): string {
  return identity.profile?.full_name || identity.user?.email || "Venue Staff";
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getRoleLabel(identity: CurrentUserIdentity): string {
  if (identity.isDevBypass) return "Development Bypass";
  return (
    identity.venueRole ||
    identity.orgRole ||
    (identity.isPlatformOwner ? "Platform Owner" : "Venue Team")
  );
}