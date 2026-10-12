import { describe, it, expect } from "vitest";
import { getInitials, getDisplayName, getRoleLabel, type CurrentUserIdentity } from "@/lib/hooks/useUserIdentity";

const base: CurrentUserIdentity = {
  authenticated: true,
  isDevBypass: false,
  user: { id: "u1", email: "w_elsoud@yahoo.com" },
  profile: { full_name: "W. Elsoud", email: "w_elsoud@yahoo.com", phone: null, avatar_url: null },
  isPlatformOwner: false,
  venueRole: "General Manager",
  venueRoleKey: "general_manager",
  orgRole: null,
  orgRoleKey: null,
  venueSlugs: ["ora"],
};

describe("user identity helpers", () => {
  it("computes initials from display name", () => {
    expect(getInitials("W. Elsoud")).toBe("WE");
    expect(getInitials("Dino")).toBe("DI");
    expect(getInitials("")).toBe("?");
  });

  it("prefers the venue-scoped role for the sidebar label", () => {
    expect(getRoleLabel(base)).toBe("General Manager");
  });

  it("falls back to org role when no venue role exists", () => {
    const orgOnly: CurrentUserIdentity = { ...base, venueRole: null, orgRole: "Organization Owner" };
    expect(getRoleLabel(orgOnly)).toBe("Organization Owner");
  });

  it("explicitly flags development bypass identity", () => {
    const dev: CurrentUserIdentity = { ...base, isDevBypass: true, profile: { full_name: "Dev Bypass Owner", email: "dev@nightops.local", phone: null, avatar_url: null } };
    expect(getRoleLabel(dev)).toBe("Development Bypass");
  });

  it("falls back to email when no profile name exists", () => {
    const noName: CurrentUserIdentity = { ...base, profile: null };
    expect(getDisplayName(noName)).toBe("w_elsoud@yahoo.com");
  });
});