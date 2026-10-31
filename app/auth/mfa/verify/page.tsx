"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function MFAVerifyPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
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
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333]">
        <div className="text-center">
          <h1 className="text-3xl font-bold" style={{ color: "#d8aa55" }}>Two-Factor Auth</h1>
          <p className="mt-2 text-gray-400">Enter the code from your authenticator app</p>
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
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white tracking-widest text-center text-lg font-mono"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-2 px-4 rounded font-medium transition-colors"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Verify
          </button>
        </form>
      </div>
    </div>
  );
}
