"use client";

interface BookingConfirmationProps {
  bookingReference: string;
  confirmationToken: string;
  cancellationToken: string;
  venueName: string;
  accent: string;
  guestName: string;
  date: string;
  time: string;
  serviceName?: string;
  onDone: () => void;
}

function formatDisplayDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return isoDate;
  }
}

export function BookingConfirmation({
  bookingReference,
  confirmationToken,
  cancellationToken,
  venueName,
  accent,
  guestName,
  date,
  time,
  serviceName,
  onDone,
}: BookingConfirmationProps) {
  const cancelUrl = `${window.location.origin}/book/cancel?token=${cancellationToken}&ref=${bookingReference}`;

  return (
    <div className="space-y-6">
      {/* Success header */}
      <div className="text-center">
        <div
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: `${accent}20`, border: `2px solid ${accent}44` }}
        >
          <svg className="h-8 w-8" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-[#f2f2ed]">Booking Confirmed!</h2>
        <p className="mt-1 text-sm text-[#9eb0b5]">
          Thanks, {guestName}. Your request for {venueName} has been received.
        </p>
      </div>

      {/* Booking details */}
      <div
        className="rounded-2xl border p-5 space-y-4"
        style={{ borderColor: `${accent}22`, backgroundColor: `${accent}06` }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#9eb0b5]">Reference</span>
          <span className="font-mono text-sm font-bold tracking-wider" style={{ color: accent }}>
            {bookingReference}
          </span>
        </div>

        <div className="h-px bg-white/5" />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-[#9eb0b5]">Date</span>
            <p className="mt-0.5 text-sm font-medium text-[#f2f2ed]">
              {formatDisplayDate(date)}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#9eb0b5]">Time</span>
            <p className="mt-0.5 text-sm font-medium text-[#f2f2ed]">{time}</p>
          </div>
        </div>

        {serviceName && (
          <div>
            <span className="text-xs text-[#9eb0b5]">Service</span>
            <p className="mt-0.5 text-sm font-medium text-[#f2f2ed]">{serviceName}</p>
          </div>
        )}
      </div>

      {/* Tokens info */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
        <p className="text-xs text-[#788080]">
          Keep your reference number. To manage your booking, you may need the reference and a confirmation link sent to your contact details.
        </p>
      </div>

      {/* Cancel link */}
      {cancellationToken && (
        <div className="rounded-xl border border-red-900/30 bg-red-950/20 px-4 py-3">
          <p className="text-xs text-red-300/70">
            Need to cancel?{" "}
            <a
              href={cancelUrl}
              className="underline underline-offset-2 hover:text-red-200"
            >
              Cancel this booking
            </a>
          </p>
        </div>
      )}

      {/* Done button */}
      <button
        type="button"
        onClick={onDone}
        className="h-12 w-full rounded-xl font-medium text-black transition hover:opacity-90"
        style={{ backgroundColor: accent }}
      >
        Done
      </button>
    </div>
  );
}