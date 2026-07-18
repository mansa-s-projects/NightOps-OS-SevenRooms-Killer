"use client";

import { useState, useCallback, useEffect } from "react";
import {
  BookingServiceSelector,
  BookingDatePicker,
  BookingTimeSelector,
  BookingGuestForm,
  BookingConfirmation,
} from "@/components/booking";
import type { BookingService, GuestFormData } from "@/components/booking";

interface CalendarData {
  id: string;
  name: string;
  slug: string;
  public_description: string | null;
  calendar_type: string | null;
  default_duration_minutes: number;
  slot_interval_minutes: number;
  capacity_per_slot: number;
  require_phone: boolean;
  require_email: boolean;
  require_guest_notes: boolean;
  color: string;
  timezone: string;
  minimum_notice_minutes: number;
  maximum_advance_days: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  auto_confirm: boolean;
  require_approval: boolean;
  services: (BookingService & { calendar_id: string })[];
}

interface AvailableSlot {
  time: string;
  label: string;
  available: boolean;
}

interface BookPageClientProps {
  venueId: string;
  venueName: string;
  accent: string;
  calendars: CalendarData[];
}

type Step = "calendar" | "service" | "datetime" | "guest" | "confirming" | "done";

export function BookPageClient({
  venueId,
  venueName,
  accent,
  calendars,
}: BookPageClientProps) {
  const [step, setStep] = useState<Step>("calendar");
  const [selectedCalendar, setSelectedCalendar] = useState<CalendarData | null>(null);
  const [selectedService, setSelectedService] = useState<BookingService | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [guestData, setGuestData] = useState<GuestFormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [guestErrors, setGuestErrors] = useState<Partial<Record<keyof GuestFormData, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<{
    reference: string;
    confirmationToken: string;
    cancellationToken: string;
  } | null>(null);

  // Compute min/max dates
  const today = new Date();
  const minDate = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const maxAdvanceDays = selectedCalendar?.maximum_advance_days ?? 90;
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + maxAdvanceDays);
  const maxDateStr = maxDate.toISOString().split("T")[0];

  // Load available slots when date changes
  useEffect(() => {
    if (!selectedCalendar || !date) {
      setSlots([]);
      setTime(null);
      return;
    }

    let cancelled = false;

    async function loadSlots() {
      const cal = selectedCalendar;
      if (!cal) return;

      setSlotsLoading(true);
      setSlotsError(null);
      setTime(null);

      try {
        const params = new URLSearchParams({
          calendar_id: cal.id,
          date,
        });
        if (selectedService?.id) {
          params.set("service_id", selectedService.id);
        }

        const res = await fetch(`/api/booking/available-slots?${params}`);
        const data = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setSlotsError(data.error || "Failed to load available slots");
          setSlots([]);
        } else {
          setSlots(data.slots ?? []);
        }
      } catch (e) {
        if (!cancelled) {
          setSlotsError("Network error loading time slots");
          setSlots([]);
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    }

    loadSlots();
    return () => { cancelled = true; };
  }, [selectedCalendar, selectedService, date]);

  // Validation
  const validateGuest = useCallback((): boolean => {
    const errors: Partial<Record<keyof GuestFormData, string>> = {};

    if (!guestData.firstName.trim()) {
      errors.firstName = "First name is required";
    }

    if (selectedCalendar?.require_phone && !guestData.phone.trim()) {
      errors.phone = "Phone number is required";
    } else if (guestData.phone.trim() && !/^[\d\s+\-()]{7,20}$/.test(guestData.phone.trim())) {
      errors.phone = "Invalid phone number";
    }

    if (selectedCalendar?.require_email && !guestData.email.trim()) {
      errors.email = "Email address is required";
    } else if (guestData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestData.email.trim())) {
      errors.email = "Invalid email address";
    }

    setGuestErrors(errors);
    return Object.keys(errors).length === 0;
  }, [guestData, selectedCalendar]);

  // Submit booking
  const handleSubmit = useCallback(async () => {
    if (!validateGuest()) return;
    if (!selectedCalendar || !date || !time) return;

    setStep("confirming");
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/booking/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendar_id: selectedCalendar.id,
          venue_id: venueId,
          service_id: selectedService?.id ?? null,
          date,
          time,
          firstName: guestData.firstName.trim(),
          lastName: guestData.lastName.trim() || undefined,
          email: guestData.email.trim() || undefined,
          phone: guestData.phone.trim() || undefined,
          notes: guestData.notes.trim() || undefined,
          attendeeCount: 1,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || "Booking failed. Please try again.");
        setSubmitting(false);
        setStep("guest");
        return;
      }

      setBookingResult({
        reference: data.booking.reference,
        confirmationToken: data.booking.confirmationToken,
        cancellationToken: data.booking.cancellationToken,
      });
      setStep("done");
    } catch (e) {
      setSubmitError("Network error. Please try again.");
      setSubmitting(false);
      setStep("guest");
    }
  }, [validateGuest, selectedCalendar, selectedService, date, time, guestData, venueId]);

  // Reset everything
  const handleReset = useCallback(() => {
    setStep("calendar");
    setSelectedCalendar(null);
    setSelectedService(null);
    setDate("");
    setTime(null);
    setSlots([]);
    setGuestData({ firstName: "", lastName: "", email: "", phone: "", notes: "" });
    setGuestErrors({});
    setSubmitError(null);
    setBookingResult(null);
  }, []);

  // --- Step: Done (confirmation) ---
  if (step === "done" && bookingResult) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <BookingConfirmation
          bookingReference={bookingResult.reference}
          confirmationToken={bookingResult.confirmationToken}
          cancellationToken={bookingResult.cancellationToken}
          venueName={venueName}
          accent={accent}
          guestName={guestData.firstName}
          date={date}
          time={time ?? ""}
          serviceName={selectedService?.name}
          onDone={handleReset}
        />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      {/* Progress indicator */}
      <div className="flex items-center justify-center gap-2 mb-6">
        {["calendar", "service", "datetime", "guest"].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-medium transition-colors ${
                step === s || (step !== "calendar" && step !== "service" && step !== "datetime" && step !== "guest" && step !== "confirming" && step !== "done")
                  ? "text-black"
                  : step === s
                    ? "text-black"
                    : "border border-white/10 text-[#5c6a6b]"
              }`}
              style={{
                backgroundColor:
                  step === s || (step === "confirming" && s === "guest")
                    ? accent
                    : "transparent",
              }}
            >
              {i + 1}
            </div>
            {i < 3 && (
              <div
                className="h-px w-6 sm:w-8"
                style={{
                  backgroundColor:
                    (step !== "calendar" && step !== "service" && step !== "datetime" && step !== "guest" && step !== "confirming" && step !== "done") ||
                    (step === "service" && s === "calendar") ||
                    (step === "datetime" && (s === "calendar" || s === "service")) ||
                    (step === "guest" || step === "confirming" || step === "done")
                      ? accent
                      : "#202424",
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step: Calendar selection */}
      {step === "calendar" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Choose a booking type</h2>
          <p className="text-xs text-[#9eb0b5]">
            Select what you&apos;d like to book
          </p>
          <div className="grid gap-2">
            {calendars.map((cal) => (
              <button
                key={cal.id}
                type="button"
                onClick={() => {
                  setSelectedCalendar(cal);
                  setSelectedService(null);
                  setDate("");
                  setTime(null);
                  if (cal.services.length > 0) {
                    setStep("service");
                  } else {
                    setStep("datetime");
                  }
                }}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-left transition hover:border-white/25"
              >
                <div className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-[#f2f2ed]">
                    {cal.name}
                  </span>
                  {cal.public_description && (
                    <span className="block text-xs text-[#9eb0b5] mt-0.5 line-clamp-2">
                      {cal.public_description}
                    </span>
                  )}
                  {cal.services.length > 0 && (
                    <span className="mt-1.5 inline-block text-[10px] text-[#788080]">
                      {cal.services.length} service{cal.services.length !== 1 ? "s" : ""} available
                    </span>
                  )}
                </div>
                <svg
                  className="ml-3 h-5 w-5 flex-shrink-0 text-[#788080]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step: Service selection */}
      {step === "service" && selectedCalendar && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStep("calendar")}
            className="mb-2 flex items-center gap-1 text-xs text-[#9eb0b5] hover:text-[#f2f2ed] transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <BookingServiceSelector
            calendarId={selectedCalendar.id}
            onSelect={(svc) => {
              setSelectedService(svc);
              setDate("");
              setTime(null);
              setStep("datetime");
            }}
            selected={selectedService}
          />
          <button
            type="button"
            onClick={() => {
              setSelectedService(null);
              setDate("");
              setTime(null);
              setStep("datetime");
            }}
            className="w-full h-11 rounded-xl border border-white/10 text-sm text-[#9eb0b5] hover:text-[#f2f2ed] hover:border-white/25 transition"
          >
            Skip — no specific service
          </button>
        </div>
      )}

      {/* Step: Date & Time */}
      {step === "datetime" && (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => {
              if (selectedCalendar && selectedCalendar.services.length > 0) {
                setStep("service");
              } else {
                setStep("calendar");
              }
            }}
            className="flex items-center gap-1 text-xs text-[#9eb0b5] hover:text-[#f2f2ed] transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <BookingDatePicker
            value={date}
            onChange={(d) => {
              setDate(d);
              setTime(null);
            }}
            minDate={minDate}
            maxDate={maxDateStr}
          />

          {date && (
            <BookingTimeSelector
              slots={slots}
              selected={time}
              onSelect={setTime}
              loading={slotsLoading}
              error={slotsError}
            />
          )}

          <button
            type="button"
            disabled={!date || !time}
            onClick={() => setStep("guest")}
            className="h-12 w-full rounded-xl font-medium text-black transition disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            Continue
          </button>
        </div>
      )}

      {/* Step: Guest info */}
      {step === "guest" && (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => setStep("datetime")}
            className="flex items-center gap-1 text-xs text-[#9eb0b5] hover:text-[#f2f2ed] transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          {/* Summary */}
          <div
            className="rounded-xl border p-3 text-xs"
            style={{ borderColor: `${accent}22`, backgroundColor: `${accent}06` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[#9eb0b5]">Date</span>
              <span className="text-[#f2f2ed] font-medium">
                {date ? new Date(date + "T00:00:00").toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                }) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[#9eb0b5]">Time</span>
              <span className="text-[#f2f2ed] font-medium">{time ?? "—"}</span>
            </div>
            {selectedService && (
              <div className="flex items-center justify-between mt-1">
                <span className="text-[#9eb0b5]">Service</span>
                <span className="text-[#f2f2ed] font-medium">{selectedService.name}</span>
              </div>
            )}
          </div>

          <BookingGuestForm
            data={guestData}
            onChange={setGuestData}
            requirePhone={selectedCalendar?.require_phone ?? true}
            requireEmail={selectedCalendar?.require_email ?? false}
            requireNotes={selectedCalendar?.require_guest_notes ?? false}
            errors={guestErrors}
          />

          {submitError && (
            <div className="rounded-xl border border-red-800/40 bg-red-950/30 px-4 py-3 text-xs text-red-300">
              {submitError}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="h-12 w-full rounded-xl font-medium text-black transition disabled:opacity-50 hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Submitting…
              </span>
            ) : (
              "Confirm Booking"
            )}
          </button>
        </div>
      )}

      {/* Confirming state */}
      {step === "confirming" && (
        <div className="flex flex-col items-center justify-center py-12">
          <svg className="animate-spin h-8 w-8 mb-4" style={{ color: accent }} viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-[#9eb0b5]">Finalizing your booking…</p>
        </div>
      )}
    </div>
  );
}