"use client";

export interface GuestFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
}

interface BookingGuestFormProps {
  data: GuestFormData;
  onChange: (data: GuestFormData) => void;
  requirePhone: boolean;
  requireEmail: boolean;
  requireNotes: boolean;
  errors: Partial<Record<keyof GuestFormData, string>>;
}

export function BookingGuestForm({
  data,
  onChange,
  requirePhone,
  requireEmail,
  requireNotes,
  errors,
}: BookingGuestFormProps) {
  function update<K extends keyof GuestFormData>(field: K, value: GuestFormData[K]) {
    onChange({ ...data, [field]: value });
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
        Your Details
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <input
            type="text"
            value={data.firstName}
            onChange={(e) => update("firstName", e.target.value)}
            placeholder="First name *"
            className={`h-12 w-full rounded-xl border bg-black/30 px-4 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 ${
              errors.firstName ? "border-red-500/60" : "border-white/10"
            }`}
          />
          {errors.firstName && (
            <p className="mt-1 text-[10px] text-red-400">{errors.firstName}</p>
          )}
        </div>
        <div>
          <input
            type="text"
            value={data.lastName}
            onChange={(e) => update("lastName", e.target.value)}
            placeholder="Last name"
            className={`h-12 w-full rounded-xl border bg-black/30 px-4 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 ${
              errors.lastName ? "border-red-500/60" : "border-white/10"
            }`}
          />
          {errors.lastName && (
            <p className="mt-1 text-[10px] text-red-400">{errors.lastName}</p>
          )}
        </div>
      </div>

      <div>
        <input
          type="email"
          value={data.email}
          onChange={(e) => update("email", e.target.value)}
          placeholder={requireEmail ? "Email address *" : "Email address (optional)"}
          className={`h-12 w-full rounded-xl border bg-black/30 px-4 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 ${
            errors.email ? "border-red-500/60" : "border-white/10"
          }`}
        />
        {errors.email && (
          <p className="mt-1 text-[10px] text-red-400">{errors.email}</p>
        )}
      </div>

      <div>
        <input
          type="tel"
          value={data.phone}
          onChange={(e) => update("phone", e.target.value)}
          placeholder={requirePhone ? "Phone number *" : "Phone number (optional)"}
          className={`h-12 w-full rounded-xl border bg-black/30 px-4 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 ${
            errors.phone ? "border-red-500/60" : "border-white/10"
          }`}
        />
        {errors.phone && (
          <p className="mt-1 text-[10px] text-red-400">{errors.phone}</p>
        )}
      </div>

      {requireNotes && (
        <div>
          <textarea
            value={data.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Special requests, occasion, preferences…"
            rows={3}
            className={`h-24 w-full rounded-xl border bg-black/30 px-4 py-3 text-sm text-[#f2f2ed] outline-none transition focus:border-[#d8aa55]/50 resize-none ${
              errors.notes ? "border-red-500/60" : "border-white/10"
            }`}
          />
          {errors.notes && (
            <p className="mt-1 text-[10px] text-red-400">{errors.notes}</p>
          )}
        </div>
      )}
    </div>
  );
}