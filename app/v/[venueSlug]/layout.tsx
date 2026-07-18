"use client";

import { usePathname } from "next/navigation";
import { SidebarProvider, useSidebar } from "@/lib/hooks/useSidebar";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

const NO_SHELL_ROUTES = ["/login", "/auth/login", "/auth/callback", "/no-access"];

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { collapsed, openMobile, venueSlug } = useSidebar();

  const isNoShell = NO_SHELL_ROUTES.some((r) => pathname.includes(r));
  if (isNoShell) return <>{children}</>;

  return (
    <div className="dash-shell">
      <CommandSidebar />
      <main className={`dash-main ${collapsed ? "collapsed" : ""}`}>
        <button className="dash-mobile-btn" onClick={openMobile} aria-label="Open menu">
          <span />
          <span />
          <span />
        </button>
        {children}
      </main>
    </div>
  );
}

export default function VenueDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <DashboardShell>{children}</DashboardShell>
    </SidebarProvider>
  );
}