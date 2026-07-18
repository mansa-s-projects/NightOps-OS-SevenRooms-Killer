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
  collapsed = false,
}: ExpandableNavGroupProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(() => {
    // Start open if any child is active
    const hasActiveChild = children.some((child) => pathname.includes(child.href.replace("[venueSlug]", "")));
    return hasActiveChild;
  });

  // Check if any child is active
  const hasActiveChild = children.some((child) => {
    const href = child.href.replace("[venueSlug]", "");
    return pathname.includes(href);
  });

  // Auto-open when a child becomes active
  useEffect(() => {
    if (hasActiveChild && !isOpen) {
      setIsOpen(true);
    }
  }, [hasActiveChild, isOpen]);

  const handleToggle = () => {
    if (collapsed) return;
    const newState = !isOpen;
    setIsOpen(newState);
    if (persistCollapsed && typeof window !== "undefined") {
      const key = `nav-collapsed-${id}`;
      localStorage.setItem(key, String(newState));
    }
  };

  // In collapsed mode, just show the icon with no expand/collapse
  if (collapsed) {
    return (
      <div className={`eg ${active || hasActiveChild ? "active" : ""}`}>
        <span className="eg-icon">{icon}</span>
      </div>
    );
  }

  return (
    <div className={`eg ${active || hasActiveChild ? "active" : ""}`}>
      <button
        onClick={handleToggle}
        className={`eg-header ${isOpen ? "open" : ""}`}
        aria-expanded={isOpen}
        aria-label={`Toggle ${label}`}
      >
        <span className="eg-icon">{icon}</span>
        <span className="eg-label">{label}</span>
        <span className="eg-toggle" aria-hidden="true">
          {isOpen ? "▼" : "▶"}
        </span>
      </button>

      {isOpen && (
        <div className="eg-children">
          {children.map((child) => {
            const isChildActive = pathname.includes(child.href.replace("[venueSlug]", ""));
            return (
              <Link
                key={child.id}
                href={child.href}
                className={`eg-child ${isChildActive ? "active" : ""}`}
              >
                <span className="eg-child-label">{child.label}</span>
                {child.badge && (
                  <span className="eg-child-badge">{child.badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .eg { width: 100%; }
        .eg-header {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 7px 14px;
          background: transparent;
          border: none;
          color: #788080;
          font-size: 13px;
          font-weight: 500;
          text-align: left;
          cursor: pointer;
          transition: all 0.15s ease;
          min-height: 34px;
          flex-shrink: 0;
        }
        .eg-header:hover {
          color: #a0b0b0;
          background: rgba(212, 169, 77, 0.05);
        }
        .eg.active .eg-header {
          color: #d4a94d;
        }
        .eg-icon {
          flex-shrink: 0;
          font-size: 15px;
          width: 20px;
          text-align: center;
        }
        .eg-label {
          flex: 1;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          white-space: nowrap;
        }
        .eg-toggle {
          flex-shrink: 0;
          font-size: 8px;
          color: #5d6463;
          transition: transform 0.2s;
        }
        .eg-header.open .eg-toggle {
          transform: rotate(0deg);
        }

        .eg-children {
          display: flex;
          flex-direction: column;
          gap: 1px;
          padding: 2px 0 4px 8px;
        }
        .eg-child {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 12px 5px 30px;
          color: #6b7280;
          text-decoration: none;
          font-size: 12px;
          font-weight: 400;
          transition: all 0.15s ease;
          border-radius: 3px;
          white-space: nowrap;
          min-height: 28px;
        }
        .eg-child:hover {
          color: #9ca3af;
          background: rgba(107, 114, 128, 0.08);
        }
        .eg-child.active {
          color: #d4a94d;
          background: rgba(212, 169, 77, 0.1);
          font-weight: 500;
        }
        .eg-child-label {
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .eg-child-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 18px;
          height: 16px;
          padding: 0 4px;
          background: #d4a94d;
          color: #0a0a0a;
          border-radius: 2px;
          font-size: 9px;
          font-weight: 600;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}