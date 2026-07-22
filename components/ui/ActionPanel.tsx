'use client';

import React, { ReactNode, useEffect, useState } from 'react';

export interface ActionPanelProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  position?: 'right' | 'bottom' | 'center';
}

/**
 * Reusable in-page drawer/modal/bottom-sheet action container.
 * Keeps Show Command operations within the workspace without page navigation.
 * Automatically adapts to mobile (< 768px) with bottom-sheet position.
 */
export const ActionPanel: React.FC<ActionPanelProps> = ({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
  size = 'md',
  position = 'right',
}) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!isOpen) return null;

  // On mobile, always use bottom sheet regardless of position prop
  const effectivePosition = isMobile ? 'bottom' : position;

  const getWidthClass = () => {
    if (isMobile) return 'w-full';
    switch (size) {
      case 'sm':
        return 'w-96';
      case 'lg':
        return 'w-2/3';
      default:
        return 'w-1/2';
    }
  };

  const getPositionClass = () => {
    if (effectivePosition === 'bottom') {
      return 'fixed bottom-0 left-0 right-0 max-h-[60vh] rounded-t-lg';
    }
    if (effectivePosition === 'center') {
      return 'fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-lg max-h-96';
    }
    return 'fixed right-0 top-0 bottom-0 rounded-none';
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
        onClick={onClose}
        style={{ animation: 'fadeIn 150ms ease-out' }}
      />

      {/* Panel */}
      <div
        className={`${getPositionClass()} ${size !== 'sm' && size !== 'lg' ? getWidthClass() : ''} bg-zinc-950 border-l border-zinc-800 z-50 flex flex-col shadow-2xl`}
        style={{ animation: 'slideIn 200ms ease-out' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900">
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-zinc-100">{title}</h2>
            {subtitle && <p className="text-xs text-zinc-500 mt-1">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded hover:bg-zinc-800 transition-colors text-zinc-400 hover:text-zinc-200"
            aria-label="Close"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slideIn {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
      `}</style>
    </>
  );
};
