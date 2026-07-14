"use client";

import { useState } from "react";
import { updatePassword } from "../actions";

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<"idle" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleUpdate(formData: FormData) {
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;
    
    if (password !== confirmPassword) {
      setStatus("error");
      setErrorMsg("Passwords do not match");
      return;
    }

    const res = await updatePassword(formData);
    if (res?.error) {
      setStatus("error");
      setErrorMsg(res.error);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333]">
        <div className="text-center">
          <h1 className="text-3xl font-bold" style={{ color: "#d8aa55" }}>Set New Password</h1>
          <p className="mt-2 text-gray-400">Enter your new secure password below</p>
        </div>
        
        <form action={handleUpdate} className="space-y-4">
          {status === "error" && (
            <div className="p-3 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="password">New Password</label>
            <input 
              id="password"
              name="password" 
              type="password" 
              required 
              minLength={8}
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="confirmPassword">Confirm Password</label>
            <input 
              id="confirmPassword"
              name="confirmPassword" 
              type="password" 
              required 
              minLength={8}
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-2 px-4 rounded font-medium transition-colors"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
