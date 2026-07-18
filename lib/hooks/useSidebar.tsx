"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useParams, usePathname } from "next/navigation";

interface SidebarContextType {
  collapsed: boolean;
  mobileOpen: boolean;
  venueSlug: string;
  toggleCollapse: () => void;
  closeMobile: () => void;
  openMobile: () => void;
}

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  mobileOpen: false,
  venueSlug: "ora",
  toggleCollapse: () => {},
  closeMobile: () => {},
  openMobile: () => {},
});

export function SidebarProvider({ children }: { children: ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("sidebar-collapsed");
    if (stored === "true") setCollapsed(true);
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem("sidebar-collapsed", String(next));
      return next;
    });
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <SidebarContext.Provider value={{ collapsed, mobileOpen, venueSlug, toggleCollapse, closeMobile, openMobile }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  return useContext(SidebarContext);
}
