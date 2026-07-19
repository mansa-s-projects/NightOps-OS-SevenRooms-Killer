"use client";

import { useState } from "react";
import { resetPasswordForEmail } from "../actions";

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleReset(formData: FormData) {
    const res = await resetPasswordForEmail(formData);
    if (res.error) {
      setStatus("error");
      setErrorMsg(res.error);
    } else {
      setStatus("success");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070808] text-white">
      <div className="w-full max-w-md space-y-6 rounded-[4px] border border-[#202424] bg-[#0d0f0f] p-8 shadow-xl">
        <div className="text-center">
          <h1 className="font-display text-3xl font-medium" style={{ color: "#d8aa55" }}>Reset Password</h1>
          <p className="mt-2 text-[#788080]">Enter your email to receive a reset link</p>
        </div>
        
        {status === "success" ? (
          <div className="p-4 bg-green-900/30 border border-green-800 rounded text-green-400 text-center">
            Check your email for the password reset link.
          </div>
        ) : (
          <form action={handleReset} className="space-y-4">
            {status === "error" && (
              <div className="p-3 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="email">Email</label>
              <input 
                id="email"
                name="email" 
                type="email" 
                required 
                className="min-h-[44px] w-full rounded-[4px] border border-[#202424] bg-[#0a0c0c] px-4 py-2 text-base text-white focus:border-[#d8aa55] focus:outline-none focus:ring-2 focus:ring-[#d8aa55]/25"
              />
            </div>
            <button 
              type="submit" 
              className="min-h-[44px] w-full rounded-[4px] px-4 py-2 text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
              style={{ backgroundColor: "#d8aa55", color: "#000" }}
            >
              Send Reset Link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
