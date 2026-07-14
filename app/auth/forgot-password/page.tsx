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
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333]">
        <div className="text-center">
          <h1 className="text-3xl font-bold" style={{ color: "#d8aa55" }}>Reset Password</h1>
          <p className="mt-2 text-gray-400">Enter your email to receive a reset link</p>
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
                className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white"
              />
            </div>
            <button 
              type="submit" 
              className="w-full py-2 px-4 rounded font-medium transition-colors"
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
