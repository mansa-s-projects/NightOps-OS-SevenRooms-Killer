"use client";

import { useState, FormEvent } from "react";

const ROLES = ["staff_member", "general_manager", "duty_manager", "supervisor", "department_head", "finance", "hr", "promoter", "organization_owner", "group_executive", "finance_controller", "auditor"];

function Input({ label, type, value, onChange, placeholder, required }: {
  label: string; type: string; value: string;
  onChange: (v: string) => void; placeholder?: string; required?: boolean;
}) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ display: "block", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#7a9090", marginBottom: 6 }}>
        {label}{required && <span style={{ color: "#f87171", marginLeft: 4 }}>*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        style={{
          width: "100%", height: 44, padding: "0 14px", borderRadius: 10,
          border: "1px solid rgba(142, 165, 170, 0.2)",
          background: "rgba(0,0,0,0.3)", color: "#f7f0e5", fontSize: 14, outline: "none",
          boxSizing: "border-box",
        }}
      />
    </label>
  );
}

interface CreatedUser {
  userId: string;
  email: string;
  fullName?: string;
  role?: string;
  warning?: string;
}

export default function TeamPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("staff_member");
  const [organizationId, setOrganizationId] = useState("");
  const [venueId, setVenueId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedUser | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setCreated(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fullName, role, organizationId, venueId: venueId || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create user.");
        return;
      }
      setCreated(data);
      setEmail("");
      setPassword("");
      setFullName("");
      setRole("staff_member");
    } catch {
      setError("Network error — could not reach API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", background: "#050808", color: "#f2f2ed", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "48px 24px" }}>

        <header style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "#d9ad61", margin: 0 }}>Create Team Member</h1>
          <p style={{ color: "#788080", fontSize: 14, marginTop: 8 }}>
            Provision a new Supabase Auth user and assign a role. The user will be able to log in immediately with the credentials provided below.
          </p>
        </header>

        {/* Success Banner */}
        {created && (
          <div style={{
            marginBottom: 28, padding: "16px 20px", borderRadius: 12,
            border: "1px solid rgba(74,222,128,0.25)", background: "rgba(74,222,128,0.05)",
          }}>
            <p style={{ margin: 0, fontWeight: 600, color: "#4ade80" }}>✓ User created successfully</p>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "#9eb0b5" }}>
              ID: <code style={{ color: "#d9ad61" }}>{created.userId}</code> · Email: <code style={{ color: "#d9ad61" }}>{created.email}</code> · Role: <code style={{ color: "#d9ad61" }}>{created.role}</code>
            </p>
            {created.warning && (
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#fbbf24" }}>⚠ {created.warning}</p>
            )}
          </div>
        )}

        {/* Form Card */}
        <div style={{ border: "1px solid #1e2424", borderRadius: 16, overflow: "hidden", background: "#0b0e0e" }}>
          <div style={{ padding: "20px 24px", borderBottom: "1px solid #1a1f1f" }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#f2f2ed" }}>New User Details</h2>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: 24, display: "grid", gap: 20 }}>
            <Input label="Full Name" type="text" value={fullName} onChange={setFullName} placeholder="Omar Al Mazrouei" />

            <Input label="Email Address" type="email" value={email} onChange={setEmail} placeholder="omar@ww.group" required />

            <Input label="Temporary Password" type="password" value={password} onChange={setPassword} placeholder="Min 8 characters" required />

            <label style={{ display: "block" }}>
              <span style={{ display: "block", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#7a9090", marginBottom: 6 }}>
                ROLE
              </span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={{
                  width: "100%", height: 44, padding: "0 14px", borderRadius: 10,
                  border: "1px solid rgba(142,165,170,0.2)",
                  background: "rgba(0,0,0,0.3)", color: "#f7f0e5", fontSize: 14, outline: "none",
                }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r.replace("_", " ").toUpperCase()}</option>
                ))}
              </select>
            </label>

            <Input label="Organization ID" type="text" value={organizationId} onChange={setOrganizationId} required />
            <Input label="Venue ID (required for venue roles)" type="text" value={venueId} onChange={setVenueId} />

            {error && (
              <div style={{ padding: "12px 16px", borderRadius: 10, border: "1px solid rgba(248,113,113,0.25)", background: "rgba(248,113,113,0.07)", fontSize: 13, color: "#f87171" }}>
                {error}
              </div>
            )}

            <div style={{ paddingTop: 4 }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  height: 44, padding: "0 28px", borderRadius: 10,
                  border: "1px solid rgba(241, 210, 148, 0.35)",
                  background: "linear-gradient(105deg, #9a6b27 0%, #e0b866 48%, #a8782f 100%)",
                  color: "#06151a", fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1, transition: "all 0.2s",
                }}
              >
                {loading ? "Creating…" : "Create User"}
              </button>
            </div>
          </form>
        </div>

        <p style={{ marginTop: 24, fontSize: 12, color: "#555f5f", textAlign: "center" }}>
          Users are created via the Supabase Auth Admin API using the service role key. Credentials are never stored in the browser.
        </p>
      </div>
    </main>
  );
}

