// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: { id: "caller", email: "caller@test.invalid", isPlatformOwner: false } as any,
  context: null as any, permission: true, records: {} as Record<string, any[]>,
  writes: [] as any[], createUser: vi.fn(), deleteUser: vi.fn(), profileError: false, membershipError: false,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/guards", () => ({ requireUser: vi.fn(async () => state.user) }));
vi.mock("@/lib/auth/canonical-resolver", () => ({ resolveUserAuthContext: vi.fn(async () => state.context) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user }, error: null }) } }) }));
vi.mock("@/lib/api-helpers", () => ({ getRateLimitKey: () => "test", checkRateLimit: () => true }));
vi.mock("@/lib/auth/scoped-permissions", () => ({ assertScopedPermission: vi.fn(async () => {
  if (!state.permission) throw new Error("Unauthorized: Permission denied");
}) }));
vi.mock("@/lib/supabase/serviceRole", () => ({ createServiceRoleClient: () => ({
  auth: { admin: { createUser: state.createUser, deleteUser: state.deleteUser } },
  from: (table: string) => {
    const filters: [string, any][] = []; let operation = "select", payload: any;
    const finish = (single = false) => {
      const rows = (state.records[table] || []).filter(r => filters.every(([k, v]) => r[k] === v));
      if (operation !== "select") state.writes.push({ table, operation, payload, filters: [...filters], matched: rows.length });
      const error = table === "profiles" && state.profileError || table.endsWith("memberships") && state.membershipError ? { message: "injected failure" } : null;
      if (operation === "update" && !error) rows.forEach(r => Object.assign(r, payload));
      return { data: single ? rows[0] || null : rows, error };
    };
    const q: any = {
      select: () => q, eq: (k: string, v: any) => { filters.push([k, v]); return q; },
      update: (v: any) => { operation = "update"; payload = v; return q; },
      insert: (v: any) => { operation = "insert"; payload = v; return q; },
      upsert: (v: any) => { operation = "upsert"; payload = v; return q; },
      single: async () => finish(true), maybeSingle: async () => finish(true),
      then: (resolve: any, reject: any) => Promise.resolve(finish()).then(resolve, reject),
    }; return q;
  },
}) }));
import { PATCH } from "@/app/api/incidents/route";
import { POST } from "@/app/api/admin/create-user/route";
import { decideApprovalAction, createGuestAction, createTaskAction, createPayrollPeriodAction } from "@/lib/actions/db";
import { assertScopedPermission } from "@/lib/auth/scoped-permissions";

const req = (body: any) => new Request("https://nightops.test/api", { method: "POST", body: JSON.stringify(body) }) as any;
const account = { email: "new@test.invalid", password: "Strong-test-password", fullName: "New User", organizationId: "org-a", role: "staff_member", venueId: "venue-a" };
beforeEach(() => {
  vi.clearAllMocks(); state.permission = true; state.profileError = false; state.membershipError = false;
  state.user = { id: "caller", email: "caller@test.invalid", isPlatformOwner: false };
  state.context = { userId: "caller", isPlatformOwner: false, suspendedAt: null, organizationIds: [], organizationRoles: {}, venueIds: ["venue-a"], venueRoles: { "venue-a": "security" } };
  state.records = {
    venues: [{ id: "venue-a", slug: "ora", organization_id: "org-a" }],
    organizations: [{ id: "org-a" }], roles: [{ id: "staff-role", key: "staff_member", scope: "venue" }],
    incidents: [
      { id: "incident-a", venue_id: "venue-a", organization_id: "org-a", status: "open" },
      { id: "incident-b", venue_id: "venue-b", organization_id: "org-a", status: "open" },
      { id: "incident-c", venue_id: "venue-c", organization_id: "org-b", status: "open" },
    ],
    approval_requests: [{ id: "approval-b", venue_id: "venue-b", organization_id: "org-a", status: "pending" }],
  }; state.writes = [];
  state.createUser.mockResolvedValue({ data: { user: { id: "new-user" } }, error: null });
  state.deleteUser.mockResolvedValue({ error: null });
});

describe("incident handler venue isolation", () => {
  it.each(["incident-b", "incident-c", "missing"])("cannot update %s by supplying an authorized venue slug", async id => {
    const response = await PATCH(req({ id, venueSlug: "ora", status: "closed" }));
    expect(response.status).toBe(404);
    expect(state.records.incidents.every(r => r.status === "open")).toBe(true);
  });
  it("updates an authorized incident and checks the scoped mutation permission", async () => {
    expect((await PATCH(req({ id: "incident-a", venueSlug: "ora", status: "resolved" }))).status).toBe(200);
    expect(state.records.incidents[0].status).toBe("resolved");
    expect(assertScopedPermission).toHaveBeenCalledWith(state.context, "org-a", "venue-a", "incidents.manage");
  });
  it("denies low privilege callers before mutation", async () => {
    state.permission = false;
    expect((await PATCH(req({ id: "incident-a", venueSlug: "ora", status: "closed" }))).status).toBe(403);
    expect(state.writes).toEqual([]);
  });
});

describe("service-role account provisioning", () => {
  it("rejects unauthenticated callers before createUser", async () => {
    state.user = null;
    expect((await POST(req(account))).status).toBe(401);
    expect(state.createUser).not.toHaveBeenCalled();
  });
  it("rejects ordinary venue members", async () => {
    expect((await POST(req(account))).status).toBe(403);
    expect(state.createUser).not.toHaveBeenCalled();
  });
  it("rejects an organization owner targeting a different organization", async () => {
    state.context.organizationRoles = { "org-b": "organization_owner" };
    expect((await POST(req(account))).status).toBe(403);
    expect(state.createUser).not.toHaveBeenCalled();
  });
  it("rejects platform ownership escalation", async () => {
    state.context.isPlatformOwner = true;
    expect((await POST(req({ ...account, role: "platform_owner" }))).status).toBe(403);
    expect(state.createUser).not.toHaveBeenCalled();
  });
  it("rejects a venue outside the target organization", async () => {
    state.context.organizationRoles = { "org-a": "organization_owner" };
    expect((await POST(req({ ...account, venueId: "venue-b" }))).status).toBe(400);
    expect(state.createUser).not.toHaveBeenCalled();
  });
  it("creates only real profile columns and persists the selected membership", async () => {
    state.context.organizationRoles = { "org-a": "organization_owner" };
    expect((await POST(req(account))).status).toBe(201);
    const profile = state.writes.find(w => w.table === "profiles").payload;
    expect(profile).toEqual({ id: "new-user", email: account.email, full_name: account.fullName });
    expect(state.writes.find(w => w.table === "venue_memberships").payload).toMatchObject({ organization_id: "org-a", venue_id: "venue-a", role_id: "staff-role", status: "active" });
  });
  it.each(["profileError", "membershipError"] as const)("rolls back the auth account after %s", async key => {
    state.context.isPlatformOwner = true; state[key] = true;
    expect((await POST(req(account))).status).toBe(500);
    expect(state.deleteUser).toHaveBeenCalledWith("new-user");
  });
});

describe("server action permissions", () => {
  it.each([
    () => decideApprovalAction("ora", "approval-b", "approved"),
    () => createGuestAction("ora", { full_name: "Guest" }),
    () => createTaskAction("ora", { title: "Task" }),
    () => createPayrollPeriodAction("ora", "2026-10-01", "2026-10-31"),
  ])("denies low-privilege direct action invocation", async invoke => {
    state.permission = false;
    await expect(invoke()).rejects.toThrow("Permission denied");
    expect(state.writes).toEqual([]);
  });
  it("scopes approval decisions to both organization and venue", async () => {
    await decideApprovalAction("ora", "approval-b", "approved");
    expect(state.records.approval_requests[0].status).toBe("pending");
    expect(assertScopedPermission).toHaveBeenCalledWith(state.context, "org-a", "venue-a", "approval.decide");
    expect(state.writes[0].filters).toContainEqual(["venue_id", "venue-a"]);
  });
});
