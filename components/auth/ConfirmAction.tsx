"use client";

import { useState } from "react";

interface ConfirmActionProps {
  onConfirm: (password: string) => Promise<void>;
  onCancel: () => void;
  title?: string;
  description?: string;
}

export function ConfirmAction({ 
  onConfirm, 
  onCancel, 
  title = "Confirm Action", 
  description = "Please enter your password to confirm this sensitive action." 
}: ConfirmActionProps) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      await onConfirm(password);
    } catch (err: any) {
      setError(err.message || "Action failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="text-sm text-gray-400 mt-1">{description}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1" htmlFor="confirm-password">
              Password
            </label>
            <input 
              id="confirm-password"
              type="password" 
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>
          
          <div className="flex gap-3 justify-end pt-2">
            <button 
              type="button" 
              onClick={onCancel}
              disabled={loading}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:bg-[#e0b766] transition-colors disabled:opacity-50"
            >
              {loading ? "Confirming..." : "Confirm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
