"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavChild {
  id: string;
  label: string;
  href: string;
  icon?: string;
  badge?: string | number;
}

interface ExpandableNavGroupProps {
  id: string;
  label: string;
  icon: string;
  children: NavChild[];
  active?: boolean;
  persistCollapsed?: boolean;
  collapsed?: boolean;
}

export function ExpandableNavGroup({
  id,
  label,
  icon,
  children,
  active = false,
  persistCollapsed = true,
}: ExpandableNavGroupProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(() => {
    if (persistCollapsed && typeof window !== "undefined") {
      const key = `nav-collapsed-${id}`;
      const collapsed = localStorage.getItem(key);
      if (collapsed !== null) {
        return collapsed === "false";
      }
    }
    return active;
  });

  // Check if any child is active
  const hasActiveChild = children.some((child) => pathname.includes(child.href));

  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);

    if (persistCollapsed && typeof window !== "undefined") {
      const key = `nav-collapsed-${id}`;
      localStorage.setItem(key, String(newState));
    }
  };

  return (
    <>
      <button
        onClick={handleToggle}
        className={`nav-group-header ${active || hasActiveChild ? "active" : ""} ${isOpen ? "open" : ""}`}
        aria-expanded={isOpen}
        aria-label={`Toggle ${label}`}
      >
        <span className="icon">{icon}</span>
        <span className="label">{label}</span>
        <span className="toggle-icon" aria-hidden="true">
          {isOpen ? "▼" : "▶"}
        </span>
      </button>

      {isOpen && (
        <div className="nav-group-children">
          {children.map((child) => {
            const isChildActive = pathname.includes(child.href);
            return (
              <Link
                key={child.id}
                href={child.href}
                className={`nav-child ${isChildActive ? "active" : ""}`}
              >
                <span className="label">{child.label}</span>
                {child.badge && (
                  <span className="badge">{child.badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .nav-group-header {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 8px 12px;
          background: transparent;
          border: none;
          color: #788080;
          font-size: 13px;
          font-weight: 500;
          text-align: left;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .nav-group-header:hover {
          color: #a0b0b0;
          background: rgba(212, 169, 77, 0.05);
        }

        .nav-group-header.active {
          color: #d4a94d;
        }

        .nav-group-header .icon {
          flex-shrink: 0;
        }

        .nav-group-header .label {
          flex: 1;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .nav-group-header .toggle-icon {
          flex-shrink: 0;
          font-size: 10px;
          transition: transform 0.2s ease;
        }

        .nav-group-header.open .toggle-icon {
          transform: translateY(1px);
        }

        .nav-group-children {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 4px 0 4px 20px;
          animation: slideDown 0.15s ease;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            max-height: 0;
          }
          to {
            opacity: 1;
            max-height: 500px;
          }
        }

        .nav-child {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          color: #6b7280;
          text-decoration: none;
          font-size: 12px;
          font-weight: 400;
          text-transform: capitalize;
          transition: all 0.2s ease;
          border-radius: 3px;
        }

        .nav-child:hover {
          color: #9ca3af;
          background: rgba(107, 114, 128, 0.1);
        }

        .nav-child.active {
          color: #d4a94d;
          background: rgba(212, 169, 77, 0.1);
          font-weight: 500;
        }

        .nav-child .label {
          flex: 1;
        }

        .nav-child .badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 18px;
          padding: 0 4px;
          background: #d4a94d;
          color: #0a0a0a;
          border-radius: 2px;
          font-size: 10px;
          font-weight: 600;
          flex-shrink: 0;
        }
      `}</style>
    </>
  );
}
