"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function MFAVerifyPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    
    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) {
      setError("Failed to fetch MFA factors");
      return;
    }
    
    const totpFactor = factors.all.find(f => f.factor_type === 'totp' && f.status === 'verified');
    if (!totpFactor) {
      setError("No verified TOTP factor found");
      return;
    }
    
    const { error: challengeError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: totpFactor.id,
      code
    });

    if (challengeError) {
      setError(challengeError.message);
    } else {
      router.push("/owner");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070808] text-white">
      <div className="w-full max-w-md space-y-6 rounded-[4px] border border-[#202424] bg-[#0d0f0f] p-8 shadow-xl">
        <div className="text-center">
          <h1 className="font-display text-3xl font-medium" style={{ color: "#d8aa55" }}>Two-Factor Auth</h1>
          <p className="mt-2 text-[#788080]">Enter the code from your authenticator app</p>
        </div>
        
        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="code">Authentication Code</label>
            <input 
              id="code"
              type="text" 
              required 
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="min-h-[44px] w-full rounded-[4px] border border-[#202424] bg-[#0a0c0c] px-4 py-2 text-center font-mono text-lg tracking-widest text-white focus:border-[#d8aa55] focus:outline-none focus:ring-2 focus:ring-[#d8aa55]/25"
            />
          </div>
          <button 
            type="submit" 
            className="min-h-[44px] w-full rounded-[4px] px-4 py-2 text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Verify
          </button>
        </form>
      </div>
    </div>
  );
}
