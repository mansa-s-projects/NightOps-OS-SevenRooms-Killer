"use client";
import { useState, useEffect } from 'react';
import { useSupabaseClient } from '@/lib/hooks/useSupabaseClient';

interface Guest {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
}

interface Table {
  id: string;
  code: string;
  capacity: number;
  minimum_spend?: number;
}

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
  isEditing?: boolean;
  venueId: string;
  organizationId: string;
  nightSessionId?: string;
}

export function ReservationModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing,
  venueId,
  organizationId,
  nightSessionId,
}: ReservationModalProps) {
  const supabase = useSupabaseClient();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [showCreateGuest, setShowCreateGuest] = useState(false);

  const [formData, setFormData] = useState({
    guest_id: initialData?.guest_id || '',
    table_id: initialData?.table_id || '',
    party_size: initialData?.party_size || 2,
    arrival_at: initialData?.arrival_at || '',
    minimum_spend: initialData?.minimum_spend || 0,
    deposit_amount: initialData?.deposit_amount || 0,
    status: initialData?.status || 'pending',
    notes: initialData?.notes || '',
  });

  const [newGuest, setNewGuest] = useState({
    full_name: '',
    phone: '',
    email: '',
  });

  useEffect(() => {
    if (isOpen) {
      loadGuests();
      loadTables();
    }
  }, [isOpen, venueId, organizationId]);

  const loadGuests = async () => {
    try {
      setLoading(true);
      const { data, error } = await (supabase as any)
        .from('guest_profiles')
        .select('id, full_name, phone, email')
        .eq('organization_id', organizationId)
        .order('full_name');

      if (error) throw error;
      setGuests((data as Guest[]) || []);
    } catch (err) {
      console.error('Failed to load guests:', err);
      setError('Failed to load guests');
    } finally {
      setLoading(false);
    }
  };

  const loadTables = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('floor_tables')
        .select('id, code, capacity, minimum_spend')
        .eq('venue_id', venueId)
        .eq('active', true)
        .order('code');

      if (error) throw error;
      setTables((data as Table[]) || []);
    } catch (err) {
      console.error('Failed to load tables:', err);
      setError('Failed to load tables');
    }
  };

  const handleCreateGuest = async () => {
    if (!newGuest.full_name || !newGuest.phone) {
      setError('Guest name and phone are required');
      return;
    }

    try {
      setSaving(true);
      const { data, error } = await (supabase as any)
        .from('guest_profiles')
        .insert([
          {
            organization_id: organizationId,
            full_name: newGuest.full_name,
            phone: newGuest.phone,
            email: newGuest.email || null,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      const newGuestData = data as Guest;
      setGuests([...guests, newGuestData]);
      setFormData({ ...formData, guest_id: newGuestData.id });
      setShowCreateGuest(false);
      setNewGuest({ full_name: '', phone: '', email: '' });
    } catch (err) {
      console.error('Failed to create guest:', err);
      setError('Failed to create guest');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.guest_id) {
      setError('Please select or create a guest');
      return;
    }

    if (!formData.arrival_at) {
      setError('Please select an arrival time');
      return;
    }

    if (formData.party_size < 1) {
      setError('Party size must be at least 1');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...formData,
        organization_id: organizationId,
        venue_id: venueId,
        ...(nightSessionId && { night_session_id: nightSessionId }),
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      console.error('Failed to save reservation:', err);
      setError('Failed to save reservation');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#333] p-6 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">
            {isEditing ? 'Edit Reservation' : 'New Reservation'}
          </h2>
          <button
            onClick={onClose}
            disabled={saving}
            className="text-gray-400 hover:text-white disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Guest Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              Guest *
            </label>
            {!showCreateGuest ? (
              <div className="flex gap-2">
                <select
                  value={formData.guest_id}
                  onChange={(e) =>
                    setFormData({ ...formData, guest_id: e.target.value })
                  }
                  className="flex-1 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                >
                  <option value="">Select a guest...</option>
                  {guests.map((guest) => (
                    <option key={guest.id} value={guest.id}>
                      {guest.full_name} ({guest.phone})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowCreateGuest(true)}
                  className="px-3 py-2 bg-[#333] border border-[#444] rounded text-white hover:bg-[#444] transition-colors text-sm"
                >
                  + New
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-4 bg-[#222] border border-[#333] rounded">
                <input
                  type="text"
                  placeholder="Guest Full Name"
                  value={newGuest.full_name}
                  onChange={(e) =>
                    setNewGuest({ ...newGuest, full_name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#444] rounded text-white text-sm"
                  disabled={saving}
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  value={newGuest.phone}
                  onChange={(e) =>
                    setNewGuest({ ...newGuest, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#444] rounded text-white text-sm"
                  disabled={saving}
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={newGuest.email}
                  onChange={(e) =>
                    setNewGuest({ ...newGuest, email: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#444] rounded text-white text-sm"
                  disabled={saving}
                />
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleCreateGuest}
                    disabled={saving || !newGuest.full_name || !newGuest.phone}
                    className="flex-1 px-3 py-2 bg-[#57c98a] text-black rounded hover:bg-[#68d99b] transition-colors text-sm font-medium disabled:opacity-50"
                  >
                    Create Guest
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateGuest(false)}
                    className="flex-1 px-3 py-2 bg-[#333] border border-[#444] rounded text-white hover:bg-[#444] transition-colors text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-2 gap-4">
            {/* Party Size */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Party Size *
              </label>
              <input
                type="number"
                min="1"
                value={formData.party_size}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    party_size: parseInt(e.target.value) || 1,
                  })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>

            {/* Arrival Time */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Arrival Time *
              </label>
              <input
                type="datetime-local"
                value={formData.arrival_at}
                onChange={(e) =>
                  setFormData({ ...formData, arrival_at: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>

            {/* Table */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Table (Optional)
              </label>
              <select
                value={formData.table_id}
                onChange={(e) =>
                  setFormData({ ...formData, table_id: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              >
                <option value="">No table assigned</option>
                {tables.map((table) => (
                  <option key={table.id} value={table.id}>
                    {table.code} (Cap: {table.capacity})
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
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

            {/* Minimum Spend */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Minimum Spend (AED)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.minimum_spend}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    minimum_spend: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>

            {/* Deposit */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Deposit (AED)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.deposit_amount}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    deposit_amount: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                disabled={saving}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Special requests, VIP notes, etc..."
              rows={3}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm resize-none"
              disabled={saving}
            />
          </div>

          {/* Actions */}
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
              disabled={saving || loading}
              className="px-4 py-2 text-sm rounded bg-[#57c98a] text-black font-medium hover:bg-[#68d99b] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEditing ? 'Update Reservation' : 'Create Reservation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
