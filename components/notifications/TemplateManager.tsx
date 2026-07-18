"use client";

import { useState, useEffect, useCallback } from "react";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  Copy,
  Check,
  Save,
  X,
  AlertTriangle,
  Loader2,
  Mail,
  MessageSquare,
  Smartphone,
} from "lucide-react";
import { renderTemplate, extractVariables, validateTemplateVariables } from "@/lib/notifications/template-engine";

// ============================================================
// Types
// ============================================================

interface Template {
  id: string;
  organization_id: string;
  venue_id?: string;
  message_type: string;
  channel: "email" | "sms" | "whatsapp";
  subject_template?: string;
  body_template: string;
  provider_template_id?: string;
  language: "en" | "ar";
  active: boolean;
  created_at: string;
  updated_at: string;
}

const MESSAGE_TYPES = [
  { value: "booking_request_received", label: "Booking Request Received" },
  { value: "reservation_confirmed", label: "Reservation Confirmed" },
  { value: "reservation_reminder", label: "Reservation Reminder" },
  { value: "reservation_updated", label: "Reservation Updated" },
  { value: "reservation_rescheduled", label: "Reservation Rescheduled" },
  { value: "reservation_cancelled", label: "Reservation Cancelled" },
  { value: "deposit_required", label: "Deposit Required" },
  { value: "deposit_received", label: "Deposit Received" },
  { value: "waitlist_confirmed", label: "Waitlist Confirmed" },
  { value: "post_visit_followup", label: "Post-Visit Follow-up" },
];

const CHANNELS = [
  { value: "email", label: "Email", icon: Mail },
  { value: "sms", label: "SMS", icon: MessageSquare },
  { value: "whatsapp", label: "WhatsApp", icon: Smartphone },
];

// ============================================================
// Template Preview Modal
// ============================================================

function TemplatePreview({
  template,
  onClose,
}: {
  template: Template;
  onClose: () => void;
}) {
  const [variables, setVariables] = useState<Record<string, string>>({
    venue_name: "Your Venue",
    venue_phone: "+971 50 000 0000",
    venue_address: "Dubai, UAE",
    guest_first_name: "Guest",
    guest_last_name: "",
    booking_reference: "BK-00001",
    reservation_date: new Date().toLocaleDateString(),
    reservation_time: "20:00",
    guest_count: "2",
    arrival_instructions: "Please arrive 15 minutes before your reservation.",
    management_url: "https://manage.nightops.app",
    calendar_url: "https://calendar.google.com",
    deposit_amount: "500 AED",
    notes: "Corner table preferred",
  });

  const extractedVars = extractVariables(template.body_template);
  if (template.subject_template) {
    const subjectVars = extractVariables(template.subject_template);
    subjectVars.forEach((v) => {
      if (!extractedVars.includes(v)) extractedVars.push(v);
    });
  }

  const renderedBody = renderTemplate(template.body_template, variables);
  const renderedSubject = template.subject_template
    ? renderTemplate(template.subject_template, variables)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-[#1a1a1a] rounded-lg border border-[#333] max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#333] p-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-white text-sm font-medium">Preview</span>
            <span className="text-[11px] uppercase px-2 py-0.5 rounded border border-[#333] text-gray-400">
              {template.channel}
            </span>
            <span className="text-[11px] uppercase px-2 py-0.5 rounded border border-[#333] text-gray-400">
              {template.language}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Variable Editor */}
          {extractedVars.length > 0 && (
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wider mb-2 block">
                Test Variables
              </span>
              <div className="grid grid-cols-2 gap-2">
                {extractedVars.map((varName) => (
                  <div key={varName} className="flex items-center gap-2">
                    <span className="text-[11px] text-gray-400 w-28 truncate">{varName}</span>
                    <input
                      value={variables[varName] ?? ""}
                      onChange={(e) =>
                        setVariables({ ...variables, [varName]: e.target.value })
                      }
                      className="flex-1 px-2 py-1 text-xs bg-[#222] border border-[#444] rounded text-white"
                      placeholder={`{{${varName}}}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rendered Output */}
          <div>
            <span className="text-[10px] text-gray-500 uppercase tracking-wider mb-2 block">
              Rendered Output
            </span>
            {renderedSubject && (
              <div className="mb-2 p-3 bg-[#0d0d0d] border border-[#2a2a2a] rounded">
                <span className="text-[10px] text-gray-500">Subject:</span>
                <p className="text-sm text-white mt-0.5">{renderedSubject}</p>
              </div>
            )}
            <div className="p-3 bg-[#0d0d0d] border border-[#2a2a2a] rounded">
              <pre className="text-sm text-gray-200 whitespace-pre-wrap font-sans">
                {renderedBody}
              </pre>
            </div>
          </div>

          {/* Variables Used */}
          <div className="text-[10px] text-gray-500">
            Variables used: {extractedVars.length > 0 ? extractedVars.join(", ") : "none"}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Template Editor Modal
// ============================================================

function TemplateEditor({
  template,
  organizationId,
  venueId,
  onSave,
  onClose,
}: {
  template?: Template;
  organizationId: string;
  venueId?: string;
  onSave: () => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState({
    message_type: template?.message_type ?? "reservation_confirmed",
    channel: template?.channel ?? "email",
    subject_template: template?.subject_template ?? "",
    body_template: template?.body_template ?? "",
    language: template?.language ?? "en",
    active: template?.active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.body_template) {
      setError("Body template is required");
      return;
    }

    // Validate template variables
    const unknown = validateTemplateVariables(formData.body_template);
    if (unknown.length > 0) {
      setError(`Unknown variables in template: ${unknown.join(", ")}. Allowed: venue_name, guest_first_name, etc.`);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/notifications/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          venue_id: venueId ?? null,
          message_type: formData.message_type,
          channel: formData.channel,
          subject_template: formData.subject_template || null,
          body_template: formData.body_template,
          language: formData.language,
          active: formData.active,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save template");
      } else {
        setSuccess("Template saved successfully!");
        setTimeout(() => {
          onSave();
          onClose();
        }, 1000);
      }
    } catch (err) {
      setError("Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const isEmail = formData.channel === "email";
  const isEditing = !!template;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl bg-[#1a1a1a] rounded-lg border border-[#333] max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#333] p-4 flex justify-between items-center">
          <h2 className="text-white text-sm font-medium">
            {isEditing ? "Edit Template" : "Create Template"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded text-xs text-emerald-400 flex items-center gap-2">
              <Check className="w-3.5 h-3.5" />
              {success}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {/* Message Type */}
            <div className="space-y-1.5">
              <label className="block text-[11px] text-gray-400 uppercase tracking-wider">
                Message Type
              </label>
              <select
                value={formData.message_type}
                onChange={(e) => setFormData({ ...formData, message_type: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-sm text-white"
                disabled={saving}
              >
                {MESSAGE_TYPES.map((mt) => (
                  <option key={mt.value} value={mt.value}>
                    {mt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Channel */}
            <div className="space-y-1.5">
              <label className="block text-[11px] text-gray-400 uppercase tracking-wider">
                Channel
              </label>
              <div className="flex gap-2">
                {CHANNELS.map((ch) => {
                  const Icon = ch.icon;
                  const isActive = formData.channel === ch.value;
                  return (
                    <button
                      key={ch.value}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, channel: ch.value as "email" | "sms" | "whatsapp" });
                      }}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-[#d8aa55]/20 text-[#d8aa55] border border-[#d8aa55]/40"
                          : "bg-[#222] text-gray-400 border border-[#444] hover:border-[#666]"
                      }`}
                      disabled={saving}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language */}
            <div className="space-y-1.5">
              <label className="block text-[11px] text-gray-400 uppercase tracking-wider">
                Language
              </label>
              <select
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value as "en" | "ar" })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-sm text-white"
                disabled={saving}
              >
                <option value="en">English</option>
                <option value="ar">العربية (Arabic)</option>
              </select>
            </div>

            {/* Active */}
            <div className="space-y-1.5 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-600 bg-[#222] accent-[#d8aa55]"
                  disabled={saving}
                />
                <span className="text-sm text-gray-300">Active</span>
              </label>
            </div>
          </div>

          {/* Subject Template (email only) */}
          {isEmail && (
            <div className="space-y-1.5">
              <label className="block text-[11px] text-gray-400 uppercase tracking-wider">
                Subject Template{" "}
                <span className="text-gray-600 normal-case">(use {"{{variable}}"})</span>
              </label>
              <input
                value={formData.subject_template}
                onChange={(e) =>
                  setFormData({ ...formData, subject_template: e.target.value })
                }
                placeholder="Your reservation at {{venue_name}} is confirmed"
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-sm text-white"
                disabled={saving}
              />
            </div>
          )}

          {/* Body Template */}
          <div className="space-y-1.5">
            <label className="block text-[11px] text-gray-400 uppercase tracking-wider">
              Body Template{" "}
              <span className="text-gray-600 normal-case">
                (use {"{{variable}}"}) — Available: venue_name, guest_first_name, booking_reference,
                reservation_date, reservation_time, guest_count, arrival_instructions,
                management_url, calendar_url, venue_phone
              </span>
            </label>
            <textarea
              value={formData.body_template}
              onChange={(e) => setFormData({ ...formData, body_template: e.target.value })}
              placeholder={
                isEmail
                  ? "Hello {{guest_first_name}},\n\nYour reservation at {{venue_name}} has been confirmed.\n\nDate: {{reservation_date}}\nTime: {{reservation_time}}\nGuests: {{guest_count}}\n\nReference: {{booking_reference}}"
                  : "Hi {{guest_first_name}}, your {{venue_name}} reservation is confirmed for {{reservation_date}} at {{reservation_time}}. Ref: {{booking_reference}}"
              }
              rows={10}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-sm text-white font-mono resize-y"
              disabled={saving}
            />
          </div>

          {/* Usage Hint */}
          <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded text-[11px] text-gray-400">
            <strong className="text-gray-300">Template variables:</strong> Use {"{{variable_name}}"} syntax.
            Common variables: venue_name, guest_first_name, guest_last_name, booking_reference,
            reservation_date, reservation_time, guest_count, arrival_instructions, management_url,
            calendar_url, venue_phone, deposit_amount, notes.
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-2 border-t border-[#333]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm rounded font-medium text-black transition-colors disabled:opacity-50"
              style={{ background: "#d8aa55" }}
            >
              {saving ? "Saving..." : isEditing ? "Update Template" : "Create Template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Notification Template Manager
// ============================================================

interface TemplateManagerProps {
  organizationId: string;
  venueId?: string;
  accentColor?: string;
}

export function TemplateManager({
  organizationId,
  venueId,
  accentColor = "#d8aa55",
}: TemplateManagerProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterChannel, setFilterChannel] = useState<string>("");
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<Template | undefined>(undefined);
  const [showEditor, setShowEditor] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    if (!organizationId) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ organization_id: organizationId });
      if (venueId) params.set("venue_id", venueId);
      if (filterType) params.set("message_type", filterType);
      if (filterChannel) params.set("channel", filterChannel);

      const res = await fetch(`/api/notifications/templates?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load templates");
      } else {
        setTemplates(data.templates ?? []);
      }
    } catch (err) {
      setError("Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, [organizationId, venueId, filterType, filterChannel]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleDelete = async (template: Template) => {
    if (!confirm(`Delete the "${template.message_type}" ${template.channel} template?`)) return;

    setDeletingId(template.id);
    try {
      const res = await fetch(
        `/api/notifications/templates?id=${template.id}&organization_id=${organizationId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete template");
      } else {
        fetchTemplates();
      }
    } catch (err) {
      setError("Network error while deleting");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDuplicate = async (template: Template) => {
    setCopiedId(template.id);
    try {
      const res = await fetch("/api/notifications/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          venue_id: venueId ?? null,
          message_type: template.message_type,
          channel: template.channel,
          subject_template: template.subject_template || null,
          body_template: template.body_template,
          language: template.language,
          active: template.active,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to duplicate template");
      } else {
        fetchTemplates();
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setCopiedId(null);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const groupedTemplates = templates.reduce(
    (groups, t) => {
      const key = `${t.message_type}-${t.channel}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
      return groups;
    },
    {} as Record<string, Template[]>
  );

  return (
    <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Message Templates</h3>
        <button
          onClick={() => {
            setEditingTemplate(undefined);
            setShowEditor(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-medium text-black transition-colors"
          style={{ background: accentColor }}
        >
          <Plus className="w-3.5 h-3.5" />
          New Template
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-2 py-1.5 text-xs bg-[#222] border border-[#444] rounded text-gray-300"
        >
          <option value="">All Types</option>
          {MESSAGE_TYPES.map((mt) => (
            <option key={mt.value} value={mt.value}>
              {mt.label}
            </option>
          ))}
        </select>
        <select
          value={filterChannel}
          onChange={(e) => setFilterChannel(e.target.value)}
          className="px-2 py-1.5 text-xs bg-[#222] border border-[#444] rounded text-gray-300"
        >
          <option value="">All Channels</option>
          {CHANNELS.map((ch) => (
            <option key={ch.value} value={ch.value}>
              {ch.label}
            </option>
          ))}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-5 h-5 text-gray-500 animate-spin" />
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-gray-500 mb-2">No templates yet</p>
          <p className="text-xs text-gray-600">
            Create your first notification template to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {Object.entries(groupedTemplates).map(([key, group]) => {
            const typeLabel =
              MESSAGE_TYPES.find((mt) => mt.value === group[0].message_type)?.label ??
              group[0].message_type;
            const channelLabel =
              CHANNELS.find((ch) => ch.value === group[0].channel)?.label ?? group[0].channel;

            return (
              <div
                key={key}
                className="rounded-lg border border-[#2a2a2a] bg-[#0d0d0d] overflow-hidden"
              >
                {/* Group Header */}
                <div className="flex items-center justify-between px-3 py-2 bg-[#111] border-b border-[#2a2a2a]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-white">{typeLabel}</span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded border border-[#333] text-gray-400">
                      {channelLabel}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-500">
                    {group.length} language{group.length > 1 ? "s" : ""}
                  </span>
                </div>

                {/* Language Variants */}
                <div className="divide-y divide-[#2a2a2a]">
                  {group.map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between px-3 py-2 hover:bg-[#1a1a1a] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-[11px] uppercase font-medium ${
                            template.language === "ar" ? "text-emerald-400" : "text-blue-400"
                          }`}
                        >
                          {template.language === "ar" ? "🇦🇪 AR" : "🇬🇧 EN"}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            template.active
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-gray-500/10 text-gray-500"
                          }`}
                        >
                          {template.active ? "active" : "inactive"}
                        </span>
                        <span className="text-[11px] text-gray-500 truncate max-w-[200px]">
                          {template.subject_template ||
                            template.body_template.substring(0, 60) + "..."}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => setPreviewTemplate(template)}
                          className="p-1.5 rounded hover:bg-[#222] text-gray-400 hover:text-white transition-colors"
                          title="Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingTemplate(template);
                            setShowEditor(true);
                          }}
                          className="p-1.5 rounded hover:bg-[#222] text-gray-400 hover:text-white transition-colors"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(template)}
                          disabled={copiedId === template.id}
                          className="p-1.5 rounded hover:bg-[#222] text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                          title="Duplicate"
                        >
                          {copiedId === template.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(template)}
                          disabled={deletingId === template.id}
                          className="p-1.5 rounded hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === template.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewTemplate && (
        <TemplatePreview
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
        />
      )}

      {/* Editor Modal */}
      {showEditor && (
        <TemplateEditor
          template={editingTemplate}
          organizationId={organizationId}
          venueId={venueId}
          onSave={fetchTemplates}
          onClose={() => {
            setShowEditor(false);
            setEditingTemplate(undefined);
          }}
        />
      )}
    </div>
  );
}