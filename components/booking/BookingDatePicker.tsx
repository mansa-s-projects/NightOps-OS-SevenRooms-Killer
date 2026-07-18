"use client";

interface BookingDatePickerProps {
  value: string;
  onChange: (date: string) => void;
  minDate: string;
  maxDate: string;
}

export function BookingDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
}: BookingDatePickerProps) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
        Select Date
      </label>
      <input
        type="date"
        value={value}
        min={minDate}
        max={maxDate}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 focus:ring-1 focus:ring-[#d8aa55]/20 [color-scheme:dark]"
      />
      <p className="text-[10px] text-[#788080]">
        Choose a date for your booking
      </p>
    </div>
  );
}