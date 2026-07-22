'use client';

import { createClient } from '@supabase/supabase-js';

export const DEFAULT_VENUE = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'ORA Club Dubai',
  slug: 'ora',
  timezone: 'Asia/Dubai',
  organization_id: '110e7400-e29b-41d4-a706-426655440000',
} as const;

export interface ResolvedVenue {
  id: string;
  name: string;
  slug: string;
  organization_id: string;
  timezone: string;
  short?: string;
  location?: string;
  status?: 'active' | 'inactive';
}

/**
 * Authoritative venue resolver with fallback and safe error handling.
 * Queries Supabase with `.maybeSingle()` for safety, falls back to ORA defaults.
 */
export async function resolveCanonicalVenue(
  venueSlug: string
): Promise<ResolvedVenue> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn('[resolveCanonicalVenue] Missing Supabase env vars, using default');
      return DEFAULT_VENUE;
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data: venue, error } = await supabase
      .from('venues')
      .select('id, name, slug, organization_id, timezone, short, location, status')
      .eq('slug', venueSlug)
      .maybeSingle();

    if (error) {
      console.error('[resolveCanonicalVenue] Query error:', error);
      return DEFAULT_VENUE;
    }

    if (venue) {
      return {
        id: venue.id,
        name: venue.name,
        slug: venue.slug,
        organization_id: venue.organization_id,
        timezone: venue.timezone || 'Asia/Dubai',
        short: venue.short,
        location: venue.location,
        status: venue.status as 'active' | 'inactive',
      };
    }

    return DEFAULT_VENUE;
  } catch (err) {
    console.error('[resolveCanonicalVenue] Unexpected error:', err);
    return DEFAULT_VENUE;
  }
}

/**
 * Safe venue resolution with organization membership check.
 * Ensures user has access to the venue before returning data.
 */
export async function resolveCanonicalVenueWithAuth(
  venueSlug: string,
  userId: string
): Promise<ResolvedVenue | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn('[resolveCanonicalVenueWithAuth] Missing Supabase env vars');
      return null;
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data: venue, error: venueError } = await supabase
      .from('venues')
      .select('id, name, slug, organization_id, timezone, short, location, status')
      .eq('slug', venueSlug)
      .maybeSingle();

    if (venueError) {
      console.error('[resolveCanonicalVenueWithAuth] Venue query error:', venueError);
      return null;
    }

    if (!venue) {
      return null;
    }

    const { data: membership, error: membershipError } = await supabase
      .from('memberships')
      .select('id')
      .eq('user_id', userId)
      .eq('organization_id', venue.organization_id)
      .maybeSingle();

    if (membershipError) {
      console.error('[resolveCanonicalVenueWithAuth] Membership check error:', membershipError);
      return null;
    }

    if (!membership) {
      console.warn(`[resolveCanonicalVenueWithAuth] User ${userId} not in org ${venue.organization_id}`);
      return null;
    }

    return {
      id: venue.id,
      name: venue.name,
      slug: venue.slug,
      organization_id: venue.organization_id,
      timezone: venue.timezone || 'Asia/Dubai',
      short: venue.short,
      location: venue.location,
      status: venue.status as 'active' | 'inactive',
    };
  } catch (err) {
    console.error('[resolveCanonicalVenueWithAuth] Unexpected error:', err);
    return null;
  }
}
