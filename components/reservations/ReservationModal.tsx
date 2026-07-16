"use client";
import { useState, useEffect } from "react";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
  isEditing?: boolean;
}

/**
 * Adapted to the LIVE flat `reservations` table (option B).
 * Columns available: contact_phone, guest_count, reservation_date,
 * conversation_summary, status. No guest_id / table_id / venue_id.
 */
export function ReservationModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing,
}: ReservationModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    contact_phone: initialData?.contact_phone || "",
    guest_count: initialData?.guest_count || 2,
    reservation_date: initialData?.reservation_date || "",
    conversation_summary: initialData?.conversation_summary || "",
    status: initialData?.status || "pending",
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        contact_phone: initialData?.contact_phone || "",
        guest_count: initialData?.guest_count || 2,
        reservation_date: initialData?.reservation_date || "",
        conversation_summary: initialData?.conversation_summary || "",
        status: initialData?.status || "pending",
      });
      setError("");
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.contact_phone) {
      setError("Contact phone is required");
      return;
    }

    if (formData.guest_count < 1) {
      setError("Party size must be at least 1");
      return;
    }

    try {
      setSaving(true);
      await onSave({ ...formData });
      onClose();
    } catch (err) {
      console.error("Failed to save reservation:", err);
      setError("Failed to save reservation");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#333] p-6 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">
            {isEditing ? "Edit Reservation" : "New Reservation"}
          </h2>
          <button
            onClick={onClose}
            disabled={saving}
            className="text-gray-400 hover:text-white disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              Contact Phone *
            </label>
            <input
              type="tel"
              placeholder="+971 50 000 0000"
              value={formData.contact_phone}
              onChange={(e) =>
                setFormData({ ...formData, contact_phone: e.target.value })
              }
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Party Size *
              </label>
              <input
                type="number"
                min="1"
                value={formData.guest_count}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    guest_count: parseInt(e.target.value) || 1,
                  })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Reservation Date/Time *
              </label>
              <input
                type="datetime-local"
                value={formData.reservation_date}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    reservation_date: e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="arriving">Arriving</option>
                <option value="seated">Seated</option>
                <option value="paid">Paid</option>
                <option value="cancelled">Cancelled</option>
                <option value="no_show">No Show</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              Conversation Summary
            </label>
            <textarea
              value={formData.conversation_summary}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  conversation_summary: e.target.value,
                })
              }
              placeholder="Notes from the booking conversation..."
              rows={3}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm resize-none"
              disabled={saving}
            />
          </div>

          <div className="flex gap-3 justify-end pt-4 mt-6 border-t border-[#333]">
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
              className="px-4 py-2 text-sm rounded bg-[#57c98a] text-black font-medium hover:bg-[#68d99b] transition-colors disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : isEditing
                ? "Update Reservation"
                : "Create Reservation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
