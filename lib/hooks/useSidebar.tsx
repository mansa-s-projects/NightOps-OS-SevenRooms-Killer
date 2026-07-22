"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from "react";
import { useParams, usePathname } from "next/navigation";

interface SidebarContextType {
  collapsed: boolean;
  mobileOpen: boolean;
  venueSlug: string;
  isMobile: boolean;
  activeRoute: string;
  toggleCollapse: () => void;
  closeMobile: () => void;
  openMobile: () => void;
  setActiveRoute: (route: string) => void;
}

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  mobileOpen: false,
  venueSlug: "ora",
  isMobile: false,
  activeRoute: "",
  toggleCollapse: () => {},
  closeMobile: () => {},
  openMobile: () => {},
  setActiveRoute: () => {},
});

export function SidebarProvider({ children }: { children: ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeRoute, setActiveRoute] = useState("");

  // Detect mobile breakpoint (768px)
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };

    checkMobile();
    const timer = window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Load sidebar state from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("sidebar-collapsed");
    if (stored === "true") setCollapsed(true);
  }, []);

  // Track active route
  useEffect(() => {
    const route = pathname.split("/").slice(3).join("/") || "command";
    setActiveRoute(route);
  }, [pathname]);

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

  const value = useMemo(
    () => ({
      collapsed: isMobile ? false : collapsed,
      mobileOpen,
      venueSlug,
      isMobile,
      activeRoute,
      toggleCollapse: isMobile ? openMobile : toggleCollapse,
      closeMobile,
      openMobile,
      setActiveRoute,
    }),
    [collapsed, mobileOpen, venueSlug, isMobile, activeRoute, toggleCollapse, closeMobile, openMobile]
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar() {
  return useContext(SidebarContext);
}
