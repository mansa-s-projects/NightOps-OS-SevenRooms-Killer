"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

type SearchResult = {
  id: string;
  type: "Guest" | "Navigation" | "Reservation";
  title: string;
  subtitle: string;
  url: string;
};

const MOCK_DB: SearchResult[] = [
  // Guests
  { id: "g_1", type: "Guest", title: "John Doe", subtitle: "VIP • LTV: $45,000", url: "/v/ora/guests/g_1" },
  { id: "g_2", type: "Guest", title: "Mike Johnson", subtitle: "Whale • LTV: $120,000", url: "/v/ora/guests/g_3" },
  
  // Navigation
  { id: "n_1", type: "Navigation", title: "Floor Plan", subtitle: "Table Management", url: "/v/ora/floor" },
  { id: "n_2", type: "Navigation", title: "Approvals Inbox", subtitle: "Managerial Actions", url: "/v/ora/approvals" },
  { id: "n_3", type: "Navigation", title: "Integrations Hub", subtitle: "Marketplace & Webhooks", url: "/owner/integrations/marketplace" },
  { id: "n_4", type: "Navigation", title: "Global Settings", subtitle: "Access Control & Roles", url: "/owner/access" },
  
  // Reservations
  { id: "r_1", type: "Reservation", title: "Sarah Williams", subtitle: "Table VIP-2 • 6 Guests", url: "/v/ora/reservations" },
];

export function CommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Toggle Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((open) => !open);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus Input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const results = query
    ? MOCK_DB.filter((item) =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  // Keyboard Navigation through results
  useEffect(() => {
    const handleNavigation = (e: KeyboardEvent) => {
      if (!isOpen || results.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = results[selectedIndex];
        if (selected) {
          router.push(selected.url);
          setIsOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleNavigation);
    return () => window.removeEventListener("keydown", handleNavigation);
  }, [isOpen, results, selectedIndex, router]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={() => setIsOpen(false)}
      />

      {/* Palette */}
      <div className="relative w-full max-w-xl bg-[#1a1a1a] rounded-xl shadow-2xl border border-[#333] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Search Input */}
        <div className="flex items-center px-4 border-b border-[#333] bg-[#111]">
          <span className="text-gray-500 text-xl shrink-0 mr-3">🔍</span>
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent py-4 text-lg text-white placeholder-gray-500 focus:outline-none"
            placeholder="Search guests, reservations, or jump to..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
          />
          <span className="text-[10px] font-mono text-gray-500 px-2 py-1 bg-[#222] border border-[#333] rounded ml-2">ESC</span>
        </div>

        {/* Results Container */}
        <div className="max-h-[60vh] overflow-y-auto">
          {query.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              Type <kbd className="px-1.5 py-0.5 bg-[#222] border border-[#333] rounded text-gray-400 font-mono text-xs mx-1">VIP</kbd> or <kbd className="px-1.5 py-0.5 bg-[#222] border border-[#333] rounded text-gray-400 font-mono text-xs mx-1">Floor</kbd> to begin.
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No results found for "{query}".
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {results.map((item, index) => {
                const isSelected = index === selectedIndex;
                const typeColors = {
                  Guest: "text-[#d8aa55]",
                  Reservation: "text-[#a555d8]",
                  Navigation: "text-[#57c98a]",
                };

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-3 rounded cursor-pointer transition-colors ${
                      isSelected ? "bg-[#333] border border-[#444]" : "bg-transparent border border-transparent hover:bg-[#222]"
                    }`}
                    onClick={() => {
                      router.push(item.url);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <div className="flex flex-col">
                      <span className="text-white font-medium">{item.title}</span>
                      <span className="text-gray-400 text-xs">{item.subtitle}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${typeColors[item.type]}`}>
                        {item.type}
                      </span>
                      {isSelected && (
                        <span className="text-gray-500 text-xs ml-2">↵</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="p-2 border-t border-[#333] bg-[#111] flex justify-between items-center text-[10px] text-gray-500 font-mono">
          <div className="flex gap-4">
            <span><kbd className="px-1 py-0.5 bg-[#222] rounded mr-1">↑↓</kbd> to navigate</span>
            <span><kbd className="px-1 py-0.5 bg-[#222] rounded mr-1">↵</kbd> to select</span>
          </div>
          <span>NightOps OS</span>
        </div>
      </div>
    </div>
  );
}
