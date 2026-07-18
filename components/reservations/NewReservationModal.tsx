"use client";

import { useState, useEffect } from "react";

interface NewReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
  isEditing?: boolean;
}

const COUNTRY_CODES = [
  { code: "+971", label: "UAE (+971)" },
  { code: "+966", label: "KSA (+966)" },
  { code: "+974", label: "Qatar (+974)" },
  { code: "+973", label: "Bahrain (+973)" },
  { code: "+965", label: "Kuwait (+965)" },
  { code: "+968", label: "Oman (+968)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+1", label: "US/CA (+1)" },
];

const CELEBRATION_TYPES = [
  { value: "", label: "None" },
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "bachelor", label: "Bachelor Party" },
  { value: "bachelorette", label: "Bachelorette Party" },
  { value: "corporate", label: "Corporate Event" },
  { value: "private", label: "Private Party" },
  { value: "other", label: "Other" },
];

const PREFERRED_CONTACT = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone Call" },
];

const SOURCES = [
  { value: "", label: "Direct" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "tiktok", label: "TikTok" },
  { value: "google", label: "Google" },
  { value: "referral", label: "Referral" },
  { value: "walk_in", label: "Walk-in" },
  { value: "partner", label: "Partner" },
  { value: "other", label: "Other" },
];

// Parse extras from conversation_summary JSON
function parseExtras(summary: string | null | undefined): Record<string, any> {
  if (!summary) return {};
  try { return JSON.parse(summary); } catch { return { raw: summary }; }
}

function makeExtras(data: Record<string, any>): string | null {
  // Remove fields that have dedicated columns
  const meta: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (!["guest_count","contact_phone","reservation_date","status","conversation_summary","created_at","id","session_token","client_ip_range"].includes(k)) {
      if (v !== null && v !== undefined && v !== "") meta[k] = v;
    }
  }
  return Object.keys(meta).length > 0 ? JSON.stringify(meta) : null;
}

export function NewReservationModal({ isOpen, onClose, onSave, initialData, isEditing }: NewReservationModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    guest_name: "",
    contact_phone: "",
    contact_email: "",
    country_code: "+971",
    reservation_date: "",
    guest_count: 2,
    status: "pending",
    table_name: "",
    promoter_name: "",
    event_name: "",
    minimum_spend: 0,
    deposit_amount: 0,
    notes: "",
    special_requests: "",
    is_vip: false,
    is_birthday: false,
    preferred_contact_method: "whatsapp",
    source: "",
    send_confirmation: false,
    confirmation_channel: "whatsapp",
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      const extras = parseExtras(initialData.conversation_summary);
      setFormData({
        guest_name: extras.guest_name || "",
        contact_phone: initialData.contact_phone || extras.contact_phone || "",
        contact_email: extras.contact_email || "",
        country_code: extras.country_code || "+971",
        reservation_date: initialData.reservation_date || "",
        guest_count: initialData.guest_count ?? 2,
        status: initialData.status || "pending",
        table_name: extras.table_name || "",
        promoter_name: extras.promoter_name || "",
        event_name: extras.event_name || "",
        minimum_spend: extras.minimum_spend ?? 0,
        deposit_amount: extras.deposit_amount ?? 0,
        notes: extras.notes || extras.raw?.slice(0, 300) || "",
        special_requests: extras.special_requests || "",
        is_vip: extras.is_vip || false,
        is_birthday: extras.is_birthday || false,
        preferred_contact_method: extras.preferred_contact_method || "whatsapp",
        source: extras.source || "",
        send_confirmation: extras.send_confirmation || false,
        confirmation_channel: extras.confirmation_channel || "whatsapp",
      });
    } else {
      setFormData({
        guest_name: "", contact_phone: "", contact_email: "", country_code: "+971",
        reservation_date: "", guest_count: 2, status: "pending",
        table_name: "", promoter_name: "", event_name: "",
        minimum_spend: 0, deposit_amount: 0, notes: "", special_requests: "",
        is_vip: false, is_birthday: false,
        preferred_contact_method: "whatsapp", source: "",
        send_confirmation: false, confirmation_channel: "whatsapp",
      });
    }
    setError("");
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.guest_name && !formData.contact_phone) {
      setError("Guest name or phone is required");
      return;
    }
    if (!formData.reservation_date) {
      setError("Reservation date/time is required");
      return;
    }
    if (formData.guest_count < 1) {
      setError("Guest count must be at least 1");
      return;
    }

    try {
      setSaving(true);

      const fullPhone = `${formData.country_code} ${formData.contact_phone}`;

      // Build extras JSON for conversation_summary
      const extras = makeExtras({
        guest_name: formData.guest_name,
        contact_email: formData.contact_email || null,
        country_code: formData.country_code,
        table_name: formData.table_name || null,
        promoter_name: formData.promoter_name || null,
        event_name: formData.event_name || null,
        minimum_spend: formData.minimum_spend || 0,
        deposit_amount: formData.deposit_amount || 0,
        notes: formData.notes || null,
        special_requests: formData.special_requests || null,
        is_vip: formData.is_vip,
        is_birthday: formData.is_birthday,
        preferred_contact_method: formData.preferred_contact_method,
        source: formData.source || null,
        send_confirmation: formData.send_confirmation,
        confirmation_channel: formData.send_confirmation ? formData.confirmation_channel : null,
      });
      const existingSummary = extras ? makeExtras({ raw: formData.notes }) : null;

      // Only submit columns that exist in the live reservations table
      const payload: any = {
        contact_phone: fullPhone,
        guest_count: formData.guest_count,
        reservation_date: formData.reservation_date,
        status: formData.status,
        conversation_summary: extras,
      };

      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save reservation");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // —— RENDER ——
  const inputStyle = (disabled?: boolean): React.CSSProperties => ({
    width: "100%",
    padding: "8px 10px",
    background: "#111414",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "6px",
    color: "#e0e0e0",
    fontSize: "12px",
    fontFamily: "inherit",
    opacity: disabled ? 0.5 : 1,
  });
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: "10px", color: "#5d6463", marginBottom: "4px", fontWeight: 600,
  };
  const sectionTitleStyle: React.CSSProperties = {
    fontSize: "10px", color: "#d8aa55", fontWeight: 600, textTransform: "uppercase",
    letterSpacing: "0.5px", marginBottom: "10px",
  };
  const gridStyle: React.CSSProperties = {
    display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px",
  };

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(0, 0, 0, 0.8)", backdropFilter: "blur(4px)", padding: "16px",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          width: "100%", maxWidth: "640px", maxHeight: "90vh",
          background: "#0d0f0f", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "10px", display: "flex", flexDirection: "column",
          boxShadow: "0 24px 80px rgba(0,0,0,0.5)", overflow: "hidden",
        }}
      >
        {/* Header */}
        <div style={{
          padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0,
        }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "#e0e0e0", margin: 0 }}>
              {isEditing ? "Edit Reservation" : "New Reservation"}
            </h2>
            <p style={{ fontSize: "10px", color: "#5d6463", margin: "4px 0 0" }}>
              {isEditing ? "Update reservation details" : "Create a new booking for this venue"}
            </p>
          </div>
          <button onClick={onClose} disabled={saving} style={{
            background: "none", border: "none", color: "#5d6463",
            fontSize: "22px", cursor: "pointer", padding: "4px", lineHeight: 1,
            opacity: saving ? 0.5 : 1,
          }}>×</button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{
          flex: 1, overflowY: "auto", padding: "20px 24px",
          display: "flex", flexDirection: "column", gap: "20px",
        }}>
          {error && (
            <div style={{
              padding: "10px 14px", background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "6px",
              color: "#ef4444", fontSize: "11px",
            }}>{error}</div>
          )}

          {/* Guest Information */}
          <div>
            <div style={sectionTitleStyle}>Guest Information</div>
            <div style={gridStyle}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Guest Name *</label>
                <input type="text" value={formData.guest_name}
                  onChange={(e) => updateField("guest_name", e.target.value)}
                  placeholder="Full name" disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Phone *</label>
                <div style={{ display: "flex", gap: "6px" }}>
                  <select value={formData.country_code}
                    onChange={(e) => updateField("country_code", e.target.value)}
                    disabled={saving}
                    style={{ ...inputStyle(saving), minWidth: "80px" }}>
                    {COUNTRY_CODES.map((cc) => (
                      <option key={cc.code} value={cc.code}>{cc.code}</option>
                    ))}
                  </select>
                  <input type="tel" value={formData.contact_phone}
                    onChange={(e) => updateField("contact_phone", e.target.value)}
                    placeholder="50 000 0000" disabled={saving}
                    style={{ flex: 1, ...inputStyle(saving) }} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input type="email" value={formData.contact_email}
                  onChange={(e) => updateField("contact_email", e.target.value)}
                  placeholder="guest@example.com" disabled={saving} style={inputStyle(saving)} />
              </div>
            </div>
          </div>

          {/* Reservation Details */}
          <div>
            <div style={sectionTitleStyle}>Reservation Details</div>
            <div style={gridStyle}>
              <div>
                <label style={labelStyle}>Date & Time *</label>
                <input type="datetime-local" value={formData.reservation_date}
                  onChange={(e) => updateField("reservation_date", e.target.value)}
                  disabled={saving} style={{ ...inputStyle(saving), colorScheme: "dark" as any }} />
              </div>
              <div>
                <label style={labelStyle}>Guest Count *</label>
                <input type="number" min="1" max="100" value={formData.guest_count}
                  onChange={(e) => updateField("guest_count", parseInt(e.target.value) || 1)}
                  disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Event</label>
                <input type="text" value={formData.event_name}
                  onChange={(e) => updateField("event_name", e.target.value)}
                  placeholder="Event name" disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select value={formData.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  disabled={saving} style={inputStyle(saving)}>
                  {["pending", "confirmed", "arrived", "seated", "paid", "completed", "cancelled", "no_show"].map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1).replace("_", " ")}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Table</label>
                <input type="text" value={formData.table_name}
                  onChange={(e) => updateField("table_name", e.target.value)}
                  placeholder="Table name/code" disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Promoter</label>
                <input type="text" value={formData.promoter_name}
                  onChange={(e) => updateField("promoter_name", e.target.value)}
                  placeholder="Promoter name" disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Source</label>
                <select value={formData.source}
                  onChange={(e) => updateField("source", e.target.value)}
                  disabled={saving} style={inputStyle(saving)}>
                  {SOURCES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Financial */}
          <div>
            <div style={sectionTitleStyle}>Financial</div>
            <div style={gridStyle}>
              <div>
                <label style={labelStyle}>Min Spend (AED)</label>
                <input type="number" min="0" value={formData.minimum_spend}
                  onChange={(e) => updateField("minimum_spend", parseInt(e.target.value) || 0)}
                  disabled={saving} style={inputStyle(saving)} />
              </div>
              <div>
                <label style={labelStyle}>Deposit Amount (AED)</label>
                <input type="number" min="0" value={formData.deposit_amount}
                  onChange={(e) => updateField("deposit_amount", parseInt(e.target.value) || 0)}
                  disabled={saving} style={inputStyle(saving)} />
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div>
            <div style={sectionTitleStyle}>Preferences</div>
            <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontSize: "12px", color: "#e0e0e0" }}>
                <input type="checkbox" checked={formData.is_vip}
                  onChange={(e) => updateField("is_vip", e.target.checked)}
                  disabled={saving}
                  style={{ accentColor: "#d8aa55" }} /> VIP
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontSize: "12px", color: "#e0e0e0" }}>
                <input type="checkbox" checked={formData.is_birthday}
                  onChange={(e) => updateField("is_birthday", e.target.checked)}
                  disabled={saving}
                  style={{ accentColor: "#d8aa55" }} /> Birthday
              </label>
              <div>
                <label style={labelStyle}>Preferred Contact</label>
                <select value={formData.preferred_contact_method}
                  onChange={(e) => updateField("preferred_contact_method", e.target.value)}
                  disabled={saving} style={inputStyle(saving)}>
                  {PREFERRED_CONTACT.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Send Confirmation</label>
                <select value={formData.send_confirmation ? formData.confirmation_channel : "none"}
                  onChange={(e) => {
                    if (e.target.value === "none") {
                      updateField("send_confirmation", false);
                    } else {
                      updateField("send_confirmation", true);
                      updateField("confirmation_channel", e.target.value);
                    }
                  }}
                  disabled={saving} style={inputStyle(saving)}>
                  <option value="none">No</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="sms">SMS</option>
                  <option value="email">Email</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <div style={sectionTitleStyle}>Notes & Requests</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={labelStyle}>Special Requests</label>
                <textarea value={formData.special_requests}
                  onChange={(e) => updateField("special_requests", e.target.value)}
                  placeholder="Any special requests or notes"
                  disabled={saving}
                  style={{ ...inputStyle(saving), minHeight: "60px", resize: "vertical" } as any} />
              </div>
              <div>
                <label style={labelStyle}>Internal Notes</label>
                <textarea value={formData.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  placeholder="Staff-only notes"
                  disabled={saving}
                  style={{ ...inputStyle(saving), minHeight: "60px", resize: "vertical" } as any} />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            display: "flex", gap: "10px", justifyContent: "flex-end",
            borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "16px",
            position: "sticky", bottom: 0, background: "#0d0f0f",
          }}>
            <button type="button" onClick={onClose} disabled={saving}
              style={{
                padding: "8px 20px", border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "6px", background: "transparent", color: "#b0b0b0",
                fontSize: "12px", cursor: "pointer", fontWeight: 600,
                opacity: saving ? 0.5 : 1,
              }}>
              Cancel
            </button>
            <button type="submit" disabled={saving}
              style={{
                padding: "8px 24px", border: "none", borderRadius: "6px",
                background: "#d8aa55", color: "#0a0a0a", fontSize: "12px",
                cursor: "pointer", fontWeight: 700,
                opacity: saving ? 0.6 : 1,
              }}>
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Reservation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}