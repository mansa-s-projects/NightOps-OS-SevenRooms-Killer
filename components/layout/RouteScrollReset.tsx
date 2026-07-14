"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface RouteScrollResetProps {
  containerId?: string;
}

export function RouteScrollReset({ containerId = "page-scroll-container" }: RouteScrollResetProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prevPathnameRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    // Only scroll if pathname changed (not just search params changing for filtering)
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;

      // Find the scroll container
      const container = document.getElementById(containerId);
      if (container) {
        // Scroll to top with no delay
        container.scrollTop = 0;
      } else {
        // Fallback to window scroll (shouldn't happen with proper setup)
        window.scrollTo(0, 0);
      }

      // Move focus to the first H1 for accessibility
      const heading = document.querySelector('h1');
      if (heading) {
        heading.focus();
      }
    }
  }, [pathname, containerId]);

  return null;
}
