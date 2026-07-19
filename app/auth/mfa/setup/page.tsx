"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function MFASetupPage() {
  const [qrCode, setQrCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function initMfa() {
      try {
        setLoading(true);
        setError("");

        // Remove incomplete MFA enrollments before creating a new one.
        const { data: listData, error: listError } =
          await supabase.auth.mfa.listFactors();

        if (listError) {
          throw listError;
        }

        const unverified =
          listData?.all.filter(
            (factor) => factor.status === "unverified"
          ) ?? [];

        for (const factor of unverified) {
          const { error: unenrollError } =
            await supabase.auth.mfa.unenroll({
              factorId: factor.id,
            });

          if (unenrollError) {
            throw unenrollError;
          }
        }

        const { data, error: enrollError } =
          await supabase.auth.mfa.enroll({
            factorType: "totp",
          });

        if (enrollError) {
          throw enrollError;
        }

        if (!cancelled) {
          setFactorId(data.id);
          setQrCode(data.totp.qr_code);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to initialize Two-Factor Authentication setup"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initMfa();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const verificationCode = code.trim();

    if (!factorId) {
      setError("MFA setup has not been initialized.");
      return;
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      setError("Enter the six-digit code from your authenticator app.");
      return;
    }

    const { error: challengeError } =
      await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: verificationCode,
      });

    if (challengeError) {
      setError(challengeError.message);
      return;
    }

    router.replace("/owner");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070808] text-white">
        <div className="animate-pulse text-[#d8aa55]">
          Loading secure setup...
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070808] px-4 text-white">
      <div className="w-full max-w-md space-y-6 rounded-[4px] border border-[#202424] bg-[#0d0f0f] p-8 shadow-xl">
        <div className="text-center">
          <h1 className="font-display text-3xl font-medium text-[#d8aa55]">
            Setup Two-Factor Auth
          </h1>

          <p className="mt-2 text-sm text-[#788080]">
            Your organization role requires 2FA. Scan this QR code with an
            authenticator app such as Google Authenticator or Authy.
          </p>
        </div>

        {qrCode && (
          <div className="mx-auto flex w-fit justify-center rounded-lg bg-white p-4">
            <div
              className="h-48 w-48"
              dangerouslySetInnerHTML={{ __html: qrCode }}
            />
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded border border-red-800 bg-red-900/30 p-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          <div>
            <label
              className="mb-1 block text-sm font-medium"
              htmlFor="code"
            >
              Verification Code
            </label>

            <input
              id="code"
              name="code"
              type="text"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, ""))
              }
              className="min-h-[44px] w-full rounded-[4px] border border-[#202424] bg-[#0a0c0c] px-4 py-2 text-center font-mono text-lg tracking-widest text-white focus:border-[#d8aa55] focus:outline-none focus:ring-2 focus:ring-[#d8aa55]/25"
              placeholder="000000"
            />
          </div>

          <button
            type="submit"
            disabled={!factorId || code.length !== 6}
            className="min-h-[44px] w-full rounded-[4px] bg-[#d8aa55] px-4 py-2 text-sm font-semibold uppercase tracking-[0.14em] text-black transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            Verify & Complete Setup
          </button>
        </form>
      </div>
    </div>
  );
}