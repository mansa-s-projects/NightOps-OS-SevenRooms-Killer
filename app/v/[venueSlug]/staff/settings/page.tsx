"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

interface SettingSection {
  id: string;
  title: string;
  description: string;
  fields: SettingField[];
}

interface SettingField {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "toggle" | "time";
  value: string | number | boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export default function StaffSettingsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const [sections, setSections] = useState<SettingSection[]>([
    {
      id: "attendance",
      title: "Attendance Rules",
      description: "Configure check-in windows, grace periods, and late policies",
      fields: [
        { key: "check_in_window_start", label: "Check-in Window Start", type: "time", value: "21:00" },
        { key: "check_in_window_end", label: "Check-in Window End", type: "time", value: "23:00" },
        { key: "late_tolerance_minutes", label: "Late Tolerance (min)", type: "number", value: 15, placeholder: "15" },
        { key: "auto_checkout", label: "Auto Check-out After Shift", type: "toggle", value: true },
      ],
    },
    {
      id: "overtime",
      title: "Overtime Rules",
      description: "Thresholds and rate calculations for overtime hours",
      fields: [
        { key: "weekly_threshold_hours", label: "Weekly Threshold (hours)", type: "number", value: 40, placeholder: "40" },
        { key: "daily_threshold_hours", label: "Daily Threshold (hours)", type: "number", value: 10, placeholder: "10" },
        { key: "overtime_rate_multiplier", label: "Overtime Rate Multiplier", type: "number", value: 1.5, placeholder: "1.5" },
        { key: "double_time_after_hours", label: "Double Time After (hours)", type: "number", value: 12, placeholder: "12" },
      ],
    },
    {
      id: "breaks",
      title: "Break Rules",
      description: "Paid/unpaid break policies for shifts",
      fields: [
        { key: "break_duration_minutes", label: "Break Duration (min)", type: "number", value: 30, placeholder: "30" },
        { key: "break_paid", label: "Break is Paid", type: "toggle", value: false },
        { key: "break_after_hours", label: "Break After (hours worked)", type: "number", value: 4, placeholder: "4" },
      ],
    },
    {
      id: "shifts",
      title: "Shift Rules",
      description: "Default shift settings and scheduling rules",
      fields: [
        { key: "default_shift_duration", label: "Default Shift Duration (hours)", type: "number", value: 8, placeholder: "8" },
        { key: "min_shift_duration", label: "Min Shift Duration (hours)", type: "number", value: 3, placeholder: "3" },
        { key: "max_shift_duration", label: "Max Shift Duration (hours)", type: "number", value: 12, placeholder: "12" },
        { key: "min_rest_between_shifts", label: "Min Rest Between Shifts (hours)", type: "number", value: 11, placeholder: "11" },
      ],
    },
    {
      id: "leave",
      title: "Leave Policies",
      description: "Time off request rules and approval routing",
      fields: [
        { key: "auto_approve_days", label: "Auto-approve Requests Under (days)", type: "number", value: 1, placeholder: "1" },
        { key: "max_consecutive_days", label: "Max Consecutive Leave (days)", type: "number", value: 14, placeholder: "14" },
        { key: "notice_period_days", label: "Required Notice Period (days)", type: "number", value: 2, placeholder: "2" },
        { key: "allow_partial_days", label: "Allow Partial Day Requests", type: "toggle", value: true },
      ],
    },
    {
      id: "approvals",
      title: "Approval Routing",
      description: "Who approves what in the staff workflow",
      fields: [
        { key: "time_off_approver", label: "Time Off Approver", type: "select", value: "department_head", options: [
          { value: "department_head", label: "Department Head" },
          { value: "general_manager", label: "General Manager" },
          { value: "hr", label: "HR" },
          { value: "auto", label: "Auto-approve" },
        ]},
        { key: "attendance_correction_approver", label: "Attendance Correction Approver", type: "select", value: "supervisor", options: [
          { value: "supervisor", label: "Supervisor" },
          { value: "department_head", label: "Department Head" },
          { value: "hr", label: "HR" },
        ]},
        { key: "overtime_approver", label: "Overtime Approver", type: "select", value: "general_manager", options: [
          { value: "department_head", label: "Department Head" },
          { value: "general_manager", label: "General Manager" },
        ]},
      ],
    },
    {
      id: "documents",
      title: "Document Expiry Reminders",
      description: "Configure compliance document expiry notifications",
      fields: [
        { key: "reminder_days_before", label: "Remind Before Expiry (days)", type: "number", value: 30, placeholder: "30" },
        { key: "escalation_days_after", label: "Escalate After Expiry (days)", type: "number", value: 7, placeholder: "7" },
        { key: "enable_reminders", label: "Enable Auto Reminders", type: "toggle", value: true },
      ],
    },
    {
      id: "performance",
      title: "Performance Scoring",
      description: "Configure performance evaluation criteria",
      fields: [
        { key: "evaluation_frequency", label: "Evaluation Frequency", type: "select", value: "quarterly", options: [
          { value: "monthly", label: "Monthly" },
          { value: "quarterly", label: "Quarterly" },
          { value: "biannual", label: "Bi-annual" },
          { value: "annual", label: "Annual" },
        ]},
        { key: "auto_calculate_score", label: "Auto-calculate from Attendance & Tasks", type: "toggle", value: true },
        { key: "min_score_for_bonus", label: "Min Score for Bonus Eligibility (%)", type: "number", value: 80, placeholder: "80" },
      ],
    },
    {
      id: "notifications",
      title: "Notification Channels",
      description: "Where staff notifications are sent",
      fields: [
        { key: "shift_reminders", label: "Shift Reminders", type: "toggle", value: true },
        { key: "attendance_alerts", label: "Attendance Alerts", type: "toggle", value: true },
        { key: "document_expiry", label: "Document Expiry Alerts", type: "toggle", value: true },
        { key: "time_off_updates", label: "Time Off Updates", type: "toggle", value: true },
        { key: "performance_reviews", label: "Performance Review Reminders", type: "toggle", value: true },
      ],
    },
    {
      id: "invites",
      title: "Staff Invite Settings",
      description: "Configuration for inviting new staff members",
      fields: [
        { key: "invite_expiry_days", label: "Invite Link Expiry (days)", type: "number", value: 7, placeholder: "7" },
        { key: "require_email_verification", label: "Require Email Verification", type: "toggle", value: true },
        { key: "default_role", label: "Default Staff Role", type: "select", value: "staff", options: [
          { value: "staff", label: "Staff" },
          { value: "supervisor", label: "Supervisor" },
          { value: "manager", label: "Manager" },
        ]},
      ],
    },
    {
      id: "retention",
      title: "Data Retention",
      description: "How long staff data is retained",
      fields: [
        { key: "attendance_retention_months", label: "Attendance Records (months)", type: "number", value: 24, placeholder: "24" },
        { key: "timesheet_retention_months", label: "Timesheet Records (months)", type: "number", value: 36, placeholder: "36" },
        { key: "archived_staff_retention_months", label: "Archived Staff Records (months)", type: "number", value: 12, placeholder: "12" },
      ],
    },
  ]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) { setLoading(false); setError("Request timed out"); }
    }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues")
          .select("id, organization_id, settings")
          .eq("slug", venueSlug)
          .maybeSingle();

        if (!cancelled && venue) {
          setVenueId(venue.id);
          setOrganizationId(venue.organization_id);

          // Try to load saved settings
          if (venue.settings?.staff) {
            const saved = venue.settings.staff;
            setSections(prev => prev.map(section => ({
              ...section,
              fields: section.fields.map(field => ({
                ...field,
                value: saved[field.key] !== undefined ? saved[field.key] : field.value,
              })),
            })));
          }
        } else if (!cancelled) {
          setError("Venue not found");
        }
      } catch (e) {
        if (!cancelled) setError("Failed to load settings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const updateField = useCallback((sectionId: string, key: string, value: string | number | boolean) => {
    setSections(prev => prev.map(s => {
      if (s.id !== sectionId) return s;
      return {
        ...s,
        fields: s.fields.map(f => f.key === key ? { ...f, value } : f),
      };
    }));
  }, []);

  const saveSection = useCallback(async (sectionId: string) => {
    if (!venueId) return;
    try {
      setSaving(sectionId);
      setError("");

      const section = sections.find(s => s.id === sectionId);
      if (!section) return;

      const settingsMap: Record<string, any> = {};
      section.fields.forEach(f => { settingsMap[f.key] = f.value; });

      // Get current venue settings
      const { data: venue } = await (supabase as any).from("venues")
        .select("settings")
        .eq("id", venueId)
        .single();

      const currentSettings = venue?.settings || {};
      const updatedSettings = {
        ...currentSettings,
        staff: {
          ...(currentSettings.staff || {}),
          ...settingsMap,
        },
      };

      await (supabase as any).from("venues")
        .update({ settings: updatedSettings })
        .eq("id", venueId);

      setToast(`${section.title} settings saved`);
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError("Failed to save settings");
    } finally {
      setSaving(null);
    }
  }, [venueId, sections, supabase]);

  const renderField = (field: SettingField, sectionId: string) => {
    const onChange = (val: string | number | boolean) => updateField(sectionId, field.key, val);

    if (field.type === "toggle") {
      return (
        <button
          onClick={() => onChange(!field.value)}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            field.value ? "bg-[#d4a94d]" : "bg-[#333]"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
              field.value ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      );
    }

    if (field.type === "select") {
      return (
        <select
          value={field.value as string}
          onChange={(e) => onChange(e.target.value)}
          className="form-select"
        >
          {field.options?.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    }

    if (field.type === "time") {
      return (
        <input
          type="time"
          value={field.value as string}
          onChange={(e) => onChange(e.target.value)}
          className="form-input"
        />
      );
    }

    return (
      <input
        type={field.type === "number" ? "number" : "text"}
        value={field.value as string | number}
        onChange={(e) => onChange(field.type === "number" ? parseFloat(e.target.value) || 0 : e.target.value)}
        placeholder={field.placeholder}
        className="form-input"
        step={field.type === "number" ? "0.5" : undefined}
      />
    );
  };

  return (
    <section className="workspace">
      <CommandHeader title="Staff Settings" subtitle="STAFF · CONFIGURATION" />
      <div className="page-scroll">
        {error && (
          <div className="error-state">
            <span className="error-state-message">{error}</span>
            <button className="btn btn-secondary btn-sm" onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", padding: "24px 0" }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card" style={{ padding: "24px" }}>
                <div className="skeleton-block" style={{ width: "40%", height: 20, marginBottom: 12 }} />
                <div className="skeleton-line" style={{ width: "60%", marginBottom: 16 }} />
                <div className="skeleton-line" style={{ width: "80%" }} />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", paddingTop: "8px" }}>
            <div className="supporting-text" style={{ marginBottom: "8px" }}>
              Configure staff management policies for {venueSlug.toUpperCase()}. Changes apply immediately.
            </div>

            {sections.map((section) => (
              <div key={section.id} className="card">
                <div className="card-head">
                  <div>
                    <h3>{section.title}</h3>
                    <p className="tiny-text" style={{ marginTop: 4 }}>{section.description}</p>
                  </div>
                  <button
                    onClick={() => saveSection(section.id)}
                    disabled={saving === section.id}
                    className="btn btn-primary btn-sm"
                  >
                    {saving === section.id ? "Saving..." : "Save"}
                  </button>
                </div>
                <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {section.fields.map((field) => (
                    <div key={field.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                      <div style={{ flex: 1 }}>
                        <div className="label-text" style={{ textTransform: "none", letterSpacing: 0 }}>{field.label}</div>
                      </div>
                      <div style={{ maxWidth: field.type === "toggle" ? "48px" : "240px", flex: field.type === "toggle" ? "0 0 auto" : 1 }}>
                        {renderField(field, section.id)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {toast && (
          <div style={{
            position: "fixed", bottom: 24, right: 24, zIndex: 100,
            padding: "12px 20px", background: "#173b28", border: "1px solid #347a52",
            color: "#8ce0ad", borderRadius: "8px", fontSize: "13px",
            boxShadow: "0 10px 40px #000",
          }}>
            {toast}
          </div>
        )}
      </div>
    </section>
  );
}