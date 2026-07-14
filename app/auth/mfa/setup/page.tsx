"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function MFASetupPage() {
  const [qrCode, setQrCode] = useState<string>("");
  const [factorId, setFactorId] = useState<string>("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    async function initMfa() {
      // Un-enroll any unverified factors first to avoid conflicts
      const { data: listData } = await supabase.auth.mfa.listFactors();
      const unverified = listData?.factors?.filter(f => f.status === 'unverified') || [];
      for (const factor of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: factor.id });
      }

      // Enroll new TOTP factor
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
      });

      if (enrollError) {
        setError("Failed to initialize Two-Factor Authentication setup");
        setLoading(false);
        return;
      }

      if (data) {
        setFactorId(data.id);
        // Supabase returns an SVG string for the QR code
        setQrCode(data.totp.qr_code);
      }
      setLoading(false);
    }

    initMfa();
  }, [supabase]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!factorId) return;

    const { error: challengeError } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code
    });

    if (challengeError) {
      setError(challengeError.message);
    } else {
      router.push("/owner");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
        <div className="animate-pulse text-[#d8aa55]">Loading secure setup...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333]">
        <div className="text-center">
          <h1 className="text-3xl font-bold" style={{ color: "#d8aa55" }}>Setup Two-Factor Auth</h1>
          <p className="mt-2 text-gray-400 text-sm">
            Your organization role requires 2FA to be enabled. Scan this QR code with your authenticator app (e.g. Google Authenticator, Authy).
          </p>
        </div>
        
        {qrCode && (
          <div className="flex justify-center p-4 bg-white rounded-lg mx-auto w-fit">
            <div dangerouslySetInnerHTML={{ __html: qrCode }} className="w-48 h-48" />
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="code">Verification Code</label>
            <input 
              id="code"
              type="text" 
              required 
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white tracking-widest text-center text-lg font-mono"
              placeholder="000000"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-2 px-4 rounded font-medium transition-colors"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Verify & Complete Setup
          </button>
        </form>
      </div>
    </div>
  );
}
