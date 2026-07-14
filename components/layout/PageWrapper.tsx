"use client";

import React from "react";
import { RouteScrollReset } from "./RouteScrollReset";

interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function PageWrapper({ children, className = "", style }: PageWrapperProps) {
  return (
    <div id="page-scroll-container" className={`page ${className}`} style={style}>
      <RouteScrollReset />
      {children}
    </div>
  );
}
