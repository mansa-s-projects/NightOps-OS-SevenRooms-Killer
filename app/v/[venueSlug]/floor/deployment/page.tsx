"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

interface StaffProfile {
  id: string;
  full_name: string;
  email?: string;
  employment_type?: string;
}

interface ShiftRecord {
  id: string;
  staff_id: string;
  staff_profiles: StaffProfile | null;
  starts_at: string;
  ends_at: string;
  section: string | null;
  status: string;
}

interface DeploymentRecord {
  id: string;
  staff_id: string;
  staff_profiles: { id: string; full_name: string } | null;
  zone_id: string;
  venue_zones: { id: string; name: string; zone_type: string } | null;
  status: string;
  assigned_at: string;
}

interface VenueZone {
  id: string;
  name: string;
  zone_type: string;
  color?: string;
  capacity?: number;
}

interface StaffMember {
  id: string;
  full_name: string;
  role?: string;
  section: string | null;
  status: string;
  shiftStart: string;
  shiftEnd: string;
}

const ROLE_OPTIONS = ["All Roles", "Server", "Bartender", "Host", "Busser", "Security", "Manager", "VIP Host"];

const ZONE_COLORS = [
  "#3b82f6",
  "#d4a94d",
  "#8b5cf6",
  "#f59e0b",
  "#57c98a",
  "#ef4444",
  "#06b6d4",
  "#a555d8",
];

/** Resolve venue by slug using maybeSingle() with API fallback */
async function resolveVenue(supabase: any, slug: string): Promise<{ id: string; organization_id: string } | null> {
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id, organization_id")
    .eq("slug", slug)
    .maybeSingle();

  if (venue) return venue as any;

  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      if (body?.success && body?.venues?.length > 0) {
        return { id: body.venues[0].id, organization_id: body.venues[0].organization_id };
      }
    }
  } catch {
    // swallow
  }
  return null;
}

type PageState = "loading-venue" | "loading-data" | "venue-error" | "data-error" | "ready";

export default function StaffDeploymentPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [state, setState] = useState<PageState>("loading-venue");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [deployments, setDeployments] = useState<DeploymentRecord[]>([]);
  const [zones, setZones] = useState<VenueZone[]>([]);
  const [allStaff, setAllStaff] = useState<StaffProfile[]>([]);

  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [shiftFilter, setShiftFilter] = useState<string>("all");
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [assigningZone, setAssigningZone] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const cancelledRef = useRef(false);

  // Resolve venue
  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("venue-error"); setError("Request timed out"); }
    }, 15000);

    (async () => {
      try {
        const venue = await resolveVenue(supabase, venueSlug);
        if (cancelledRef.current) return;

        if (venue) {
          setVenueId(venue.id);
          setOrganizationId(venue.organization_id);
        } else {
          setState("venue-error");
          setError("Venue not found");
        }
      } catch (err: any) {
        if (!cancelledRef.current) { setState("venue-error"); setError("Failed to load venue"); }
      } finally {
        if (!cancelledRef.current) clearTimeout(timeout);
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [venueSlug, supabase]);

  // Load all data once venue resolved
  const loadData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("data-error"); setError("Request timed out"); }
    }, 15000);

    try {
      setState("loading-data");
      setError("");

      // Load shifts for selected date
      let shiftsData: any[] = [];
      let deploysData: any[] = [];
      let zonesData: any[] = [];
      let staffData: any[] = [];

      try {
        const { data, error: shiftsError } = await (supabase as any)
          .from("shifts")
          .select(`
            id,
            staff_id,
            staff_profiles!inner(id, full_name, email, employment_type),
            starts_at,
            ends_at,
            section,
            status
          `)
          .eq("venue_id", venueId)
          .gte("starts_at", `${selectedDate}T00:00:00`)
          .lte("starts_at", `${selectedDate}T23:59:59`)
          .order("starts_at", { ascending: true });

        if (!shiftsError) shiftsData = data || [];
      } catch {
        // shifts table may not exist
      }

      try {
        const { data, error: deployError } = await (supabase as any)
          .from("staff_deployments")
          .select(`
            id,
            staff_id,
            staff_profiles!inner(id, full_name),
            zone_id,
            venue_zones!inner(id, name, zone_type),
            status,
            assigned_at
          `)
          .eq("venue_id", venueId);

        if (!deployError) deploysData = data || [];
      } catch {
        // staff_deployments table may not exist
      }

      try {
        const { data, error: zonesError } = await (supabase as any)
          .from("venue_zones")
          .select("*")
          .eq("venue_id", venueId)
          .order("name");

        if (!zonesError) zonesData = data || [];
      } catch {
        // venue_zones table may not exist
      }

      try {
        const { data, error: staffError } = await (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, email, employment_type")
          .eq("organization_id", organizationId)
          .order("full_name");

        if (!staffError) staffData = data || [];
      } catch {
        // staff_profiles table may not exist
      }

      if (!cancelledRef.current) {
        setShifts(shiftsData as any);
        setDeployments(deploysData as any);
        setZones(zonesData as any);
        setAllStaff(staffData as any);
        setState("ready");
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        setError(err?.message || "Failed to load deployment data");
        setState("data-error");
      }
    } finally {
      if (!cancelledRef.current) clearTimeout(timeout);
    }
  }, [venueId, organizationId, selectedDate, supabase]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadData();
    }
  }, [venueId, organizationId, loadData]);

  // Build staff roster from shifts + allStaff
  const staffMembers = useMemo(() => {
    // Staff who have shifts today
    const shiftStaffIds = new Set(shifts.map((s) => s.staff_id));

    const roster: StaffMember[] = [];

    // Staff on shift
    for (const shift of shifts) {
      if (!shift.staff_profiles) continue;
      roster.push({
        id: shift.staff_id,
        full_name: shift.staff_profiles.full_name,
        role: shift.staff_profiles.employment_type || "Staff",
        section: shift.section,
        status: shift.status,
        shiftStart: shift.starts_at,
        shiftEnd: shift.ends_at,
      });
    }

    // Unassigned staff (not on shift today)
    for (const staff of allStaff) {
      if (!shiftStaffIds.has(staff.id)) {
        roster.push({
          id: staff.id,
          full_name: staff.full_name,
          role: staff.employment_type || "Staff",
          section: null,
          status: "unassigned",
          shiftStart: "",
          shiftEnd: "",
        });
      }
    }

    return roster;
  }, [shifts, allStaff]);

  // Filter staff
  const filteredStaff = useMemo(() => {
    let result = staffMembers;

    if (roleFilter !== "All Roles") {
      result = result.filter((s) => s.role === roleFilter);
    }

    if (shiftFilter === "active") {
      const now = new Date();
      result = result.filter(
        (s) =>
          s.shiftStart &&
          new Date(s.shiftStart) <= now &&
          s.shiftEnd &&
          new Date(s.shiftEnd) >= now
      );
    } else if (shiftFilter === "upcoming") {
      const now = new Date();
      result = result.filter(
        (s) => s.shiftStart && new Date(s.shiftStart) > now
      );
    } else if (shiftFilter === "completed") {
      const now = new Date();
      result = result.filter(
        (s) => s.shiftEnd && new Date(s.shiftEnd) < now
      );
    } else if (shiftFilter === "unassigned") {
      result = result.filter((s) => s.status === "unassigned");
    }

    return result;
  }, [staffMembers, roleFilter, shiftFilter]);

  // Build deployed staff lookup
  const deployedStaffIds = useMemo(
    () => new Set(deployments.map((d) => d.staff_id)),
    [deployments]
  );

  // Staff assigned to each zone
  const zoneStaff = useMemo(() => {
    const map = new Map<string, DeploymentRecord[]>();
    for (const zone of zones) {
      map.set(
        zone.id,
        deployments.filter((d) => d.zone_id === zone.id)
      );
    }
    return map;
  }, [zones, deployments]);

  // Roles available in staff
  const availableRoles = useMemo(() => {
    const roles = new Set(staffMembers.map((s) => s.role));
    return ["All Roles", ...Array.from(roles).sort()];
  }, [staffMembers]);

  // Assign staff to zone
  const handleAssign = useCallback(
    async (staffId: string, zoneId: string) => {
      try {
        const { error: assignError } = await (supabase as any)
          .from("staff_deployments")
          .insert({
            organization_id: organizationId,
            venue_id: venueId,
            staff_id: staffId,
            zone_id: zoneId,
            status: "active",
            assigned_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (assignError) throw assignError;
        setToast("Staff assigned to zone successfully");
        loadData();
      } catch (err: any) {
        if (err?.message?.includes("does not exist") || err?.message?.includes("relation")) {
          setToast("Staff deployment table not available. Displaying current shifts.");
        } else {
          setToast(`Failed to assign: ${err?.message || "Unknown error"}`);
        }
      }
      setAssigningZone(null);
      setSelectedStaffId(null);
    },
    [supabase, organizationId, venueId, loadData]
  );

  // Remove deployment
  const handleRemoveDeployment = useCallback(
    async (deploymentId: string) => {
      try {
        const { error: removeError } = await (supabase as any)
          .from("staff_deployments")
          .delete()
          .eq("id", deploymentId);

        if (removeError) throw removeError;
        setToast("Staff removed from zone");
        loadData();
      } catch (err: any) {
        setToast(`Failed to remove: ${err?.message || "Unknown error"}`);
      }
    },
    [supabase, loadData]
  );

  // Get unique shift times
  const shiftTimes = useMemo(() => {
    const times = new Set<string>();
    for (const s of shifts) {
      if (s.starts_at) {
        times.add(new Date(s.starts_at).toLocaleTimeString("default", { hour: "2-digit", minute: "2-digit" }));
      }
    }
    return Array.from(times).sort();
  }, [shifts]);

  if (state === "loading-venue" || state === "loading-data") {
    return (
      <section className="workspace">
        <CommandHeader title="Staff Deployment" subtitle="PERSONNEL ASSIGNMENT" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageSkeleton venue={venueSlug} />
      </section>
    );
  }

  if (state === "venue-error" || state === "data-error") {
    return (
      <section className="workspace">
        <CommandHeader title="Staff Deployment" subtitle="PERSONNEL ASSIGNMENT" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageError message={error} onRetry={() => { setError(""); setState("loading-venue"); loadData(); }} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Staff Deployment"
        subtitle="PERSONNEL ASSIGNMENT"
        query=""
        onQueryChange={() => {}}
        onAlertsClick={() => {}}
        onQuickActionClick={() => {}}
      />

      <div style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {toast && (
          <div
            style={{
              padding: "12px 16px",
              background: toast.startsWith("Failed") ? "#ef444420" : "#57c98a20",
              border: `1px solid ${toast.startsWith("Failed") ? "#ef4444" : "#57c98a"}`,
              borderRadius: "4px",
              color: toast.startsWith("Failed") ? "#ef4444" : "#57c98a",
              fontSize: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{toast}</span>
            <button onClick={() => setToast("")} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "14px", padding: "0 4px" }}>✕</button>
          </div>
        )}

        {/* Controls Bar */}
        <div
          style={{
            display: "flex",
            gap: "16px",
            alignItems: "flex-end",
            padding: "16px",
            background: "#1a1a1a",
            border: "1px solid #333",
            borderRadius: "6px",
            flexWrap: "wrap",
          }}
        >
          {/* Date picker */}
          <div>
            <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "#6b7280", marginBottom: "4px", textTransform: "uppercase" }}>
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                padding: "6px 10px",
                background: "#222",
                border: "1px solid #444",
                borderRadius: "4px",
                color: "white",
                fontSize: "12px",
              }}
            />
          </div>

          {/* Role filter */}
          <div>
            <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "#6b7280", marginBottom: "4px", textTransform: "uppercase" }}>
              Role
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{
                padding: "6px 10px",
                background: "#222",
                border: "1px solid #444",
                borderRadius: "4px",
                color: "white",
                fontSize: "12px",
                minWidth: "120px",
              }}
            >
              {availableRoles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          {/* Shift filter */}
          <div>
            <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "#6b7280", marginBottom: "4px", textTransform: "uppercase" }}>
              Shift Status
            </label>
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              style={{
                padding: "6px 10px",
                background: "#222",
                border: "1px solid #444",
                borderRadius: "4px",
                color: "white",
                fontSize: "12px",
                minWidth: "130px",
              }}
            >
              <option value="all">All Staff</option>
              <option value="active">Active Shift</option>
              <option value="upcoming">Upcoming Shift</option>
              <option value="completed">Completed Shift</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          {/* Stats */}
          <div style={{ marginLeft: "auto", display: "flex", gap: "16px", fontSize: "11px" }}>
            <div><span style={{ color: "#6b7280" }}>On Shift: </span><span style={{ color: "#57c98a", fontWeight: 700 }}>{shifts.length}</span></div>
            <div><span style={{ color: "#6b7280" }}>Deployed: </span><span style={{ color: "#3b82f6", fontWeight: 700 }}>{deployments.length}</span></div>
            <div><span style={{ color: "#6b7280" }}>Unassigned: </span><span style={{ color: "#f59e0b", fontWeight: 700 }}>{staffMembers.filter((s) => s.status === "unassigned").length}</span></div>
          </div>
        </div>

        {staffMembers.length === 0 ? (
          <PageEmpty
            message="No staff or shifts found for this venue. Add staff profiles and create shifts to enable deployment."
            actionLabel="Go to Staff"
            action={() => window.location.href = `/v/${venueSlug}/staff/directory`}
          />
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: zones.length > 0 ? "1fr 1fr" : "1fr", gap: "24px" }}>
            {/* Left column: Staff Roster */}
            <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
              <div
                style={{
                  padding: "12px 16px",
                  background: "#1a1a1a",
                  borderBottom: "1px solid #333",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: "13px", fontWeight: 600, color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                  Staff Roster
                </h3>
                <span style={{ fontSize: "11px", color: "#6b7280" }}>
                  {filteredStaff.length} staff
                </span>
              </div>

              {filteredStaff.length === 0 ? (
                <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
                  No staff match the selected filters.
                </div>
              ) : (
                <div>
                  {/* Header */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 80px 100px 100px auto",
                      gap: "0",
                      padding: "10px 16px",
                      background: "#1a1a1a",
                      borderBottom: "1px solid #333",
                      fontSize: "10px",
                      fontWeight: "600",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    <div>Name</div>
                    <div>Role</div>
                    <div>Status</div>
                    <div>Section</div>
                    <div />
                  </div>

                  {/* Staff rows */}
                  {filteredStaff.map((staff) => {
                    const isDeployed = deployedStaffIds.has(staff.id);
                    const isSelected = selectedStaffId === staff.id;

                    return (
                      <div
                        key={staff.id}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 80px 100px 100px auto",
                          gap: "0",
                          padding: "10px 16px",
                          borderBottom: "1px solid #1a1a1a",
                          alignItems: "center",
                          fontSize: "12px",
                          color: "#ddd",
                          background: isSelected ? "rgba(235, 91, 91, 0.08)" : "transparent",
                          cursor: "pointer",
                        }}
                        onClick={() => setSelectedStaffId(isSelected ? null : staff.id)}
                      >
                        <div style={{ fontWeight: 600, color: "white" }}>{staff.full_name}</div>
                        <div style={{ fontSize: "10px", color: "#6b7280", textTransform: "capitalize" }}>
                          {staff.role}
                        </div>
                        <div>
                          {staff.status === "unassigned" ? (
                            <span style={{ color: "#f59e0b", fontSize: "10px", fontWeight: 600 }}>Unassigned</span>
                          ) : (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "1px 6px",
                                borderRadius: "3px",
                                fontSize: "10px",
                                fontWeight: 600,
                                textTransform: "uppercase",
                                background: staff.status === "scheduled" ? "#3b82f620" : "#57c98a20",
                                color: staff.status === "scheduled" ? "#3b82f6" : "#57c98a",
                              }}
                            >
                              {staff.status}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "11px", color: "#6b7280" }}>
                          {staff.section || "—"}
                        </div>
                        <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                          {isDeployed ? (
                            <span style={{ fontSize: "10px", color: "#3b82f6", fontWeight: 600 }}>Deployed</span>
                          ) : staff.status !== "unassigned" && zones.length > 0 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setAssigningZone(staff.id);
                              }}
                              style={{
                                padding: "3px 8px",
                                background: "transparent",
                                border: "1px solid #333",
                                color: "#6b7280",
                                borderRadius: "3px",
                                fontSize: "10px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                              onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#3b82f6"; (e.target as HTMLButtonElement).style.color = "#3b82f6"; }}
                              onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#333"; (e.target as HTMLButtonElement).style.color = "#6b7280"; }}
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right column: Zone Map (only if zones exist) */}
            {zones.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <h3 style={{ fontSize: "13px", fontWeight: 600, color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                  Zone Assignments
                </h3>

                {zones.map((zone, idx) => {
                  const deployed = zoneStaff.get(zone.id) || [];
                  const color = ZONE_COLORS[idx % ZONE_COLORS.length];

                  return (
                    <div
                      key={zone.id}
                      style={{
                        padding: "16px",
                        background: "#1a1a1a",
                        border: "1px solid #333",
                        borderRadius: "6px",
                        borderLeft: `3px solid ${color}`,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                        <div>
                          <h4 style={{ fontSize: "13px", fontWeight: 600, color: "white", margin: 0 }}>{zone.name}</h4>
                          <span style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase" }}>
                            {zone.zone_type || "Zone"} {zone.capacity ? `· ${zone.capacity} capacity` : ""}
                          </span>
                        </div>
                        <span style={{ fontSize: "11px", color: "#6b7280" }}>
                          {deployed.length} staff
                        </span>
                      </div>

                      {deployed.length === 0 ? (
                        <p style={{ fontSize: "11px", color: "#5d6463", margin: 0, fontStyle: "italic" }}>
                          No staff assigned
                        </p>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          {deployed.map((dep) => (
                            <div
                              key={dep.id}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "6px 10px",
                                background: "#222",
                                borderRadius: "4px",
                                fontSize: "12px",
                              }}
                            >
                              <span style={{ color: "#ddd", fontWeight: 500 }}>
                                {dep.staff_profiles?.full_name || "Unknown"}
                              </span>
                              <button
                                onClick={() => handleRemoveDeployment(dep.id)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: "#6b7280",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                  padding: "2px 4px",
                                }}
                                onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.color = "#ef4444"; }}
                                onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.color = "#6b7280"; }}
                                title="Remove from zone"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Assign to Zone Modal */}
        {assigningZone && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 50,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.7)",
              backdropFilter: "blur(4px)",
              padding: "16px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "400px",
                background: "#1a1a1a",
                borderRadius: "8px",
                border: "1px solid #333",
                boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #333",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: "15px", fontWeight: 600, color: "white", margin: 0 }}>
                  Assign to Zone
                </h3>
                <button
                  onClick={() => setAssigningZone(null)}
                  style={{ background: "none", border: "none", color: "#6b7280", fontSize: "20px", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <p style={{ fontSize: "12px", color: "#6b7280", margin: "0 0 8px" }}>
                  Select a zone for this staff member:
                </p>
                {zones.map((zone, idx) => {
                  const color = ZONE_COLORS[idx % ZONE_COLORS.length];
                  return (
                    <button
                      key={zone.id}
                      onClick={() => handleAssign(assigningZone, zone.id)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        background: "#222",
                        border: "none",
                        borderLeft: `3px solid ${color}`,
                        borderRadius: "4px",
                        textAlign: "left",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                      onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.background = "#2a2a2a"; }}
                      onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.background = "#222"; }}
                    >
                      <span style={{ color: "white", fontSize: "13px", fontWeight: 500 }}>{zone.name}</span>
                      <span style={{ color: "#6b7280", fontSize: "11px" }}>
                        {zoneStaff.get(zone.id)?.length || 0} staff
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  padding: "12px 20px",
                  borderTop: "1px solid #333",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  onClick={() => setAssigningZone(null)}
                  style={{
                    padding: "6px 16px",
                    background: "transparent",
                    border: "1px solid #333",
                    color: "#6b7280",
                    borderRadius: "4px",
                    fontSize: "11px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}