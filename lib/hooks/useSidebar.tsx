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

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("sidebar-collapsed") === "true";
    }
    return false;
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile breakpoint (768px)
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Track active route directly during render (derived state)
  const activeRoute = pathname.split("/").slice(3).join("/") || "command";

  // Close mobile drawer on route change by adjusting state in render
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      if (typeof window !== "undefined") {
        localStorage.setItem("sidebar-collapsed", String(next));
      }
      return next;
    });
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);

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
      setActiveRoute: () => {},
    }),
    [collapsed, mobileOpen, venueSlug, isMobile, activeRoute, toggleCollapse, closeMobile, openMobile]
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar() {
  return useContext(SidebarContext);
}
