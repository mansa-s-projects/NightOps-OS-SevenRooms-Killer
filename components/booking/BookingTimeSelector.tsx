"use client";

interface AvailableSlot {
  time: string;
  label: string;
  available: boolean;
}

interface BookingTimeSelectorProps {
  slots: AvailableSlot[];
  selected: string | null;
  onSelect: (time: string) => void;
  loading: boolean;
  error: string | null;
}

export function BookingTimeSelector({
  slots,
  selected,
  onSelect,
  loading,
  error,
}: BookingTimeSelectorProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Time
        </label>
        <div className="animate-pulse grid grid-cols-3 sm:grid-cols-4 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-11 rounded-xl bg-white/5 border border-white/10" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Time
        </label>
        <div className="rounded-xl border border-red-800/40 bg-red-950/30 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="space-y-2">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Time
        </label>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-5 text-center text-xs text-[#9eb0b5]">
          No available time slots for this date. Try another date.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
        Select Time
      </label>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {slots.map((slot) => (
          <button
            key={slot.time}
            type="button"
            disabled={!slot.available}
            onClick={() => slot.available && onSelect(slot.time)}
            className={`h-11 rounded-xl border text-sm font-medium transition-all ${
              selected === slot.time
                ? "border-[#d8aa55] bg-[#d8aa55]/15 text-[#f2f2ed]"
                : slot.available
                  ? "border-white/10 bg-white/[0.03] text-[#9eb0b5] hover:border-white/25 hover:text-[#f2f2ed]"
                  : "border-white/5 bg-white/[0.01] text-[#4a5050] cursor-not-allowed line-through"
            }`}
          >
            {slot.label}
          </button>
        ))}
      </div>
    </div>
  );
}