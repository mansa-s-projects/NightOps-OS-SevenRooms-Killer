"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { AttendanceRepository } from "@/lib/repositories/attendance";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { PageSkeleton, PageEmpty } from "@/components/layout/PageStates";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function AttendancePage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 15000);
    (async () => {
      try {
        let venueRow: any = null;
        try { const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle(); venueRow = r.data; } catch {}
        if (!venueRow) { try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); venueRow = j.venues?.[0] || j.venue || j.data; } } catch {} }
        if (!cancelled && venueRow) {
          setVenueId((venueRow as any).id);
          setOrganizationId((venueRow as any).organization_id);
        } else if (!cancelled && !venueRow) {
          setError("Venue not found");
          if (!cancelled) setLoading(false);
        }
      } catch (err) {
        if (!cancelled) setError("Failed to load venue");
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug]);

  useEffect(() => {
    if (organizationId) {
      loadAttendance();
    }
  }, [organizationId, dateFrom, dateTo]);

  const loadAttendance = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      const data = await AttendanceRepository.list(supabase, {
        organizationId,
        venueId,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setAttendance(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load attendance:", err);
      setError("Failed to load attendance");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId, dateFrom, dateTo]);

  const filteredAttendance = useMemo(() => {
    if (!query) return attendance;
    return attendance.filter((a) => {
      const staffName = a.shift?.staff_profiles?.profile?.full_name || "";
      return staffName.toLowerCase().includes(query.toLowerCase());
    });
  }, [attendance, query]);

  const columns: TableColumn[] = [
    { key: "staffName", label: "STAFF NAME", width: "180px" },
    { key: "department", label: "DEPARTMENT", width: "140px" },
    { key: "shiftTime", label: "SHIFT", width: "150px" },
    { key: "checkedIn", label: "CHECKED IN", width: "140px" },
    { key: "checkedOut", label: "CHECKED OUT", width: "140px" },
    { key: "lateMinutes", label: "LATE (MIN)", width: "100px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const record = attendance.find((a) => a.id === row.id);
    if (!record) return "—";

    if (col.key === "staffName") {
      return <span className="font-semibold text-white">{record.shift?.staff_profiles?.profile?.full_name || "—"}</span>;
    }
    if (col.key === "department") {
      return <span className="text-gray-300">{record.shift?.staff_profiles?.department || "—"}</span>;
    }
    if (col.key === "shiftTime") {
      const start = new Date(record.shift?.starts_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      const end = new Date(record.shift?.ends_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      return <span className="text-gray-300 text-sm">{start} - {end}</span>;
    }
    if (col.key === "checkedIn") {
      return record.checked_in_at ? new Date(record.checked_in_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "—";
    }
    if (col.key === "checkedOut") {
      return record.checked_out_at ? new Date(record.checked_out_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "—";
    }
    if (col.key === "lateMinutes") {
      return record.late_minutes ? <span className="text-red-400 font-mono">{record.late_minutes}</span> : "—";
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredAttendance.map((a) => ({
    id: a.id,
    staffName: a.shift?.staff_profiles?.profile?.full_name || "—",
    department: a.shift?.staff_profiles?.department || "—",
    shiftTime: "",
    checkedIn: a.checked_in_at || "—",
    checkedOut: a.checked_out_at || "—",
    lateMinutes: a.late_minutes || 0,
  }));

  return (
    <section className="workspace">
        <CommandHeader
          title="Attendance Tracking"
          subtitle="DAILY CHECK-IN/OUT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          <div className="flex gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              />
            </div>
          </div>

          {loading ? (
            <PageSkeleton lines={5} />
          ) : tableRows.length === 0 ? (
            <PageEmpty message="No ORA attendance records for the selected date." />
          ) : (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={columns} rows={tableRows as any} renderCell={renderCell} striped />
            </div>
          )}
        </PageWrapper>
      </section>
  );
}
