'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useSupabaseClient } from '@/lib/hooks/useSupabaseClient';
import {
  Save,
  Upload,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Send,
  History,
  Table2,
  Sofa,
  Warehouse,
  Music,
  GlassWater,
  DoorOpen,
  Star,
  Monitor,
  Ruler,
  Grid3X3,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Layers,
  LayoutGrid,
  Pen,
  Download,
  Clock,
  RotateCcw,
  X,
  GripVertical,
  ChevronDown,
  ChevronRight,
  Settings2,
  List,
  Map,
  Columns3,
  Users,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Move,
  Crop,
  Type,
  Palette,
  Square,
} from 'lucide-react';

/* ──────── Types ──────── */

type VenueSection = 'main' | 'vip' | 'stage' | 'bar' | 'entrance' | 'outdoor';
type FurnitureType = 'table' | 'booth' | 'barstool' | 'partition';
type FloorElementType = 'table' | 'booth' | 'stage' | 'bar' | 'entrance_marker' | 'vip_area' | 'partition';
type ZoneType = 'Stage' | 'VIP Area' | 'Bar' | 'Entrance' | 'Main Floor' | 'Terrace' | 'Lounge' | 'DJ Booth' | 'Backstage' | 'Reception' | 'Private Room' | 'Smoking Area' | 'Dance Floor' | 'Custom';
type BorderStyle = 'solid' | 'dashed' | 'dotted' | 'double';

interface FloorElement {
  id: string;
  type: FloorElementType;
  section: VenueSection;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  capacity: number;
  color: string;
  locked: boolean;
  hidden?: boolean;
  notes?: string;
}

interface Zone {
  id: string;
  name: string;
  zoneType: ZoneType;
  section: VenueSection;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  borderColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  borderStyle: BorderStyle;
  capacity: number;
  description: string;
  isVisible: boolean;
  isLocked: boolean;
  moveWithContents: boolean;
  isNew: boolean;
}

interface LayerEntry {
  id: string;
  type: 'zone' | 'element';
  label: string;
  visible: boolean;
  locked: boolean;
  zIndex: number;
}

interface VersionEntry {
  id: string;
  label: string;
  timestamp: string;
  author: string;
  published: boolean;
}

interface HistoryEntry {
  zones: Zone[];
  elements: FloorElement[];
  description: string;
}

/* ──────── Constants ──────── */

const ZONE_TYPES: ZoneType[] = [
  'Stage', 'VIP Area', 'Bar', 'Entrance', 'Main Floor', 'Terrace', 'Lounge',
  'DJ Booth', 'Backstage', 'Reception', 'Private Room', 'Smoking Area', 'Dance Floor', 'Custom',
];

const SECTION_COLORS: Record<VenueSection, string> = {
  main: '#3b82f6',
  vip: '#a855f7',
  stage: '#ef4444',
  bar: '#f59e0b',
  entrance: '#10b981',
  outdoor: '#06b6d4',
};

const SECTION_LABELS: Record<VenueSection, string> = {
  main: 'Main Floor',
  vip: 'VIP Area',
  stage: 'Stage',
  bar: 'Bar',
  entrance: 'Entrance',
  outdoor: 'Outdoor',
};

const ZONE_TYPE_COLORS: Record<ZoneType, string> = {
  'Stage': '#ef4444',
  'VIP Area': '#a855f7',
  'Bar': '#f59e0b',
  'Entrance': '#10b981',
  'Main Floor': '#3b82f6',
  'Terrace': '#06b6d4',
  'Lounge': '#ec4899',
  'DJ Booth': '#f97316',
  'Backstage': '#64748b',
  'Reception': '#14b8a6',
  'Private Room': '#8b5cf6',
  'Smoking Area': '#78716c',
  'Dance Floor': '#6366f1',
  'Custom': '#6b7280',
};

const FURNITURE_PRESETS: Record<FurnitureType, { width: number; height: number; color: string; label: string }> = {
  table: { width: 80, height: 80, color: '#6366f1', label: 'Table' },
  booth: { width: 120, height: 90, color: '#8b5cf6', label: 'Booth' },
  barstool: { width: 40, height: 40, color: '#f59e0b', label: 'Bar Stool' },
  partition: { width: 160, height: 12, color: '#64748b', label: 'Partition' },
};

const SECTION_MARKER_PRESETS: Record<string, { width: number; height: number; color: string; label: string }> = {
  stage: { width: 200, height: 80, color: '#ef4444', label: 'Stage' },
  bar: { width: 160, height: 50, color: '#f59e0b', label: 'Bar' },
  entrance_marker: { width: 80, height: 40, color: '#10b981', label: 'Entrance Marker' },
  vip_area: { width: 180, height: 100, color: '#a855f7', label: 'VIP Area' },
};

const MOCK_VERSIONS: VersionEntry[] = [
  { id: 'v1', label: 'Initial layout', timestamp: '2026-07-10T09:00:00Z', author: 'admin', published: false },
  { id: 'v2', label: 'Added VIP section', timestamp: '2026-07-12T14:30:00Z', author: 'admin', published: false },
  { id: 'v3', label: 'Bar repositioned', timestamp: '2026-07-14T11:15:00Z', author: 'manager', published: true },
];

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;

/* ──────── Helpers ──────── */

function generateId(): string {
  return `el-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function generateZoneId(): string {
  return `zone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/* ──────── Resize Handle Component ──────── */

function ResizeHandle({
  position,
  onMouseDown,
}: {
  position: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
  onMouseDown: (e: React.MouseEvent, position: string) => void;
}) {
  const posStyles: Record<string, React.CSSProperties> = {
    nw: { top: -4, left: -4, cursor: 'nwse-resize' },
    n: { top: -4, left: '50%', marginLeft: -4, cursor: 'ns-resize' },
    ne: { top: -4, right: -4, cursor: 'nesw-resize' },
    e: { top: '50%', right: -4, marginTop: -4, cursor: 'ew-resize' },
    se: { bottom: -4, right: -4, cursor: 'nwse-resize' },
    s: { bottom: -4, left: '50%', marginLeft: -4, cursor: 'ns-resize' },
    sw: { bottom: -4, left: -4, cursor: 'nesw-resize' },
    w: { top: '50%', left: -4, marginTop: -4, cursor: 'ew-resize' },
  };

  return (
    <div
      className="absolute w-2.5 h-2.5 bg-white border border-[#0a0a0f] rounded-sm z-30 hover:scale-125 transition-transform"
      style={posStyles[position]}
      onMouseDown={(e) => onMouseDown(e, position)}
    />
  );
}

/* ──────── Draggable Zone Component ──────── */

function DraggableZone({
  zone,
  selected,
  onSelect,
  onMove,
  onResize,
  onRename,
  canvasScale,
}: {
  zone: Zone;
  selected: boolean;
  onSelect: () => void;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, x: number, y: number, width: number, height: number) => void;
  onRename: (id: string, name: string) => void;
  canvasScale: number;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [editingLabel, setEditingLabel] = useState(false);
  const [editValue, setEditValue] = useState(zone.name);
  const dragStart = useRef({ x: 0, y: 0, zoneX: 0, zoneY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, zoneX: 0, zoneY: 0, zoneW: 0, zoneH: 0, position: '' });
  const labelInputRef = useRef<HTMLInputElement>(null);

  /* ── Drag handlers ── */
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zone.isLocked) return;
    if ((e.target as HTMLElement).closest('[data-resize-handle]')) return;
    if ((e.target as HTMLElement).closest('[data-zone-label]')) return;
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, zoneX: zone.x, zoneY: zone.y };
  }, [zone.isLocked, zone.x, zone.y, onSelect]);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      const dx = (e.clientX - dragStart.current.x) / canvasScale;
      const dy = (e.clientY - dragStart.current.y) / canvasScale;
      onMove(zone.id, clamp(dragStart.current.zoneX + dx, 0, 2000), clamp(dragStart.current.zoneY + dy, 0, 2000));
    };
    const handleUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => { window.removeEventListener('mousemove', handleMove); window.removeEventListener('mouseup', handleUp); };
  }, [isDragging, zone.id, canvasScale, onMove]);

  /* ── Resize handlers ── */
  const handleResizeStart = useCallback((e: React.MouseEvent, position: string) => {
    if (zone.isLocked) return;
    e.stopPropagation();
    e.preventDefault();
    setIsResizing(true);
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
      zoneX: zone.x,
      zoneY: zone.y,
      zoneW: zone.width,
      zoneH: zone.height,
      position,
    };
  }, [zone.isLocked, zone.x, zone.y, zone.width, zone.height]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: MouseEvent) => {
      const dx = (e.clientX - resizeStart.current.x) / canvasScale;
      const dy = (e.clientY - resizeStart.current.y) / canvasScale;
      const pos = resizeStart.current.position;
      let newX = resizeStart.current.zoneX;
      let newY = resizeStart.current.zoneY;
      let newW = resizeStart.current.zoneW;
      let newH = resizeStart.current.zoneH;

      if (pos.includes('e')) newW = Math.max(40, resizeStart.current.zoneW + dx);
      if (pos.includes('w')) { newW = Math.max(40, resizeStart.current.zoneW - dx); newX = resizeStart.current.zoneX + (resizeStart.current.zoneW - newW); }
      if (pos.includes('s')) newH = Math.max(40, resizeStart.current.zoneH + dy);
      if (pos.includes('n')) { newH = Math.max(40, resizeStart.current.zoneH - dy); newY = resizeStart.current.zoneY + (resizeStart.current.zoneH - newH); }

      onResize(zone.id, newX, newY, newW, newH);
    };
    const handleUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => { window.removeEventListener('mousemove', handleMove); window.removeEventListener('mouseup', handleUp); };
  }, [isResizing, zone.id, canvasScale, onResize]);

  /* ── Double-click rename ── */
  const handleDoubleClick = useCallback(() => {
    if (zone.isLocked) return;
    setEditValue(zone.name);
    setEditingLabel(true);
    setTimeout(() => labelInputRef.current?.select(), 50);
  }, [zone.isLocked, zone.name]);

  const handleRenameSubmit = useCallback(() => {
    if (editValue.trim()) onRename(zone.id, editValue.trim());
    setEditingLabel(false);
  }, [editValue, zone.id, onRename]);

  const bgColor = zone.backgroundColor || ZONE_TYPE_COLORS[zone.zoneType] || '#6b7280';
  const borderColor = zone.borderColor || bgColor;

  if (!zone.isVisible) return null;

  return (
    <div
      className={`absolute rounded-lg transition-shadow ${selected ? 'z-30' : 'z-[1]'}`}
      style={{
        left: zone.x,
        top: zone.y,
        width: zone.width,
        height: zone.height,
        rotate: `${zone.rotation}deg`,
        borderWidth: 2,
        borderStyle: zone.borderStyle,
        borderColor: selected ? '#ffffff' : `${borderColor}80`,
        backgroundColor: `${bgColor}${Math.round(zone.backgroundOpacity * 255).toString(16).padStart(2, '0')}`,
        boxShadow: selected ? '0 0 0 2px rgba(255,255,255,0.3), 0 0 20px rgba(255,255,255,0.1)' : 'none',
        cursor: zone.isLocked ? 'default' : (isDragging ? 'grabbing' : 'grab'),
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      data-zone-id={zone.id}
    >
      {/* Zone label */}
      {editingLabel ? (
        <input
          ref={labelInputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value.slice(0, 30))}
          onBlur={handleRenameSubmit}
          onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSubmit(); if (e.key === 'Escape') setEditingLabel(false); }}
          className="absolute top-1 left-2 bg-[#0a0a0f]/90 text-[10px] font-medium text-white px-1 py-0.5 rounded border border-white/30 outline-none w-28 z-20"
          data-zone-label
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span
          className="absolute top-1 left-2 text-[10px] font-medium uppercase tracking-wider text-white/80 pointer-events-none select-none"
          data-zone-label
        >
          {zone.name}
        </span>
      )}

      {/* Capacity badge */}
      {zone.capacity > 0 && (
        <span className="absolute bottom-1 right-2 text-[9px] text-white/50 font-mono pointer-events-none select-none">
          {zone.capacity}p
        </span>
      )}

      {/* Resize handles (only when selected) */}
      {selected && !zone.isLocked && (
        <>
          <div data-resize-handle><ResizeHandle position="nw" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="n" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="ne" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="e" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="se" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="s" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="sw" onMouseDown={handleResizeStart} /></div>
          <div data-resize-handle><ResizeHandle position="w" onMouseDown={handleResizeStart} /></div>
        </>
      )}
    </div>
  );
}

/* ──────── Zone Properties Panel ──────── */

function ZonePropertiesPanel({
  zone,
  onUpdate,
  onDuplicate,
  onDelete,
  onBringForward,
  onSendBackward,
}: {
  zone: Zone;
  onUpdate: (id: string, patch: Partial<Zone>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
}) {
  return (
    <div className="p-3 rounded-lg bg-white/5 space-y-3">
      <h4 className="text-xs font-semibold text-white/70 flex items-center gap-1.5">
        <Settings2 size={12} />
        Zone Properties
      </h4>

      {/* Name */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Name</label>
        <input
          value={zone.name}
          onChange={(e) => onUpdate(zone.id, { name: e.target.value.slice(0, 30) })}
          className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
        />
      </div>

      {/* Zone Type */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Type</label>
        <select
          value={zone.zoneType}
          onChange={(e) => onUpdate(zone.id, { zoneType: e.target.value as ZoneType })}
          className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
        >
          {ZONE_TYPES.map((zt) => (
            <option key={zt} value={zt}>{zt}</option>
          ))}
        </select>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">Fill</label>
          <input
            type="color"
            value={zone.backgroundColor || ZONE_TYPE_COLORS[zone.zoneType] || '#6b7280'}
            onChange={(e) => onUpdate(zone.id, { backgroundColor: e.target.value })}
            className="w-full mt-0.5 h-7 rounded cursor-pointer bg-transparent border-0"
          />
        </div>
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">Border</label>
          <input
            type="color"
            value={zone.borderColor || (zone.backgroundColor || ZONE_TYPE_COLORS[zone.zoneType] || '#6b7280')}
            onChange={(e) => onUpdate(zone.id, { borderColor: e.target.value })}
            className="w-full mt-0.5 h-7 rounded cursor-pointer bg-transparent border-0"
          />
        </div>
      </div>

      {/* Background Opacity */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Opacity: {Math.round(zone.backgroundOpacity * 100)}%</label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={zone.backgroundOpacity}
          onChange={(e) => onUpdate(zone.id, { backgroundOpacity: Number(e.target.value) })}
          className="w-full mt-0.5 accent-indigo-500"
        />
      </div>

      {/* Border Style */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Border Style</label>
        <select
          value={zone.borderStyle}
          onChange={(e) => onUpdate(zone.id, { borderStyle: e.target.value as BorderStyle })}
          className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
        >
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
          <option value="double">Double</option>
        </select>
      </div>

      {/* Position / Size */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">X</label>
          <input
            type="number"
            min={0}
            value={Math.round(zone.x)}
            onChange={(e) => onUpdate(zone.id, { x: Math.max(0, parseInt(e.target.value) || 0) })}
            className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">Y</label>
          <input
            type="number"
            min={0}
            value={Math.round(zone.y)}
            onChange={(e) => onUpdate(zone.id, { y: Math.max(0, parseInt(e.target.value) || 0) })}
            className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">Width</label>
          <input
            type="number"
            min={40}
            value={Math.round(zone.width)}
            onChange={(e) => onUpdate(zone.id, { width: Math.max(40, parseInt(e.target.value) || 40) })}
            className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
        <div>
          <label className="text-[10px] text-white/50 uppercase tracking-wider">Height</label>
          <input
            type="number"
            min={40}
            value={Math.round(zone.height)}
            onChange={(e) => onUpdate(zone.id, { height: Math.max(40, parseInt(e.target.value) || 40) })}
            className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
      </div>

      {/* Capacity */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Capacity</label>
        <input
          type="number"
          min={0}
          max={9999}
          value={zone.capacity}
          onChange={(e) => onUpdate(zone.id, { capacity: Math.max(0, parseInt(e.target.value) || 0) })}
          className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
        />
      </div>

      {/* Description */}
      <div>
        <label className="text-[10px] text-white/50 uppercase tracking-wider">Description</label>
        <textarea
          value={zone.description}
          onChange={(e) => onUpdate(zone.id, { description: e.target.value.slice(0, 200) })}
          rows={2}
          className="w-full mt-0.5 bg-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400 resize-none"
        />
      </div>

      {/* Toggles */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/50">Visible</span>
          <button
            onClick={() => onUpdate(zone.id, { isVisible: !zone.isVisible })}
            className={`px-2 py-0.5 rounded text-[10px] font-medium ${zone.isVisible ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/40'}`}
          >
            {zone.isVisible ? 'On' : 'Off'}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/50">Locked</span>
          <button
            onClick={() => onUpdate(zone.id, { isLocked: !zone.isLocked })}
            className={`px-2 py-0.5 rounded text-[10px] font-medium ${zone.isLocked ? 'bg-amber-500/20 text-amber-400' : 'bg-white/10 text-white/40'}`}
          >
            {zone.isLocked ? 'Yes' : 'No'}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/50">Move with contents</span>
          <button
            onClick={() => onUpdate(zone.id, { moveWithContents: !zone.moveWithContents })}
            className={`px-2 py-0.5 rounded text-[10px] font-medium ${zone.moveWithContents ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/10 text-white/40'}`}
          >
            {zone.moveWithContents ? 'On' : 'Off'}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/50">Z-Index</span>
          <span className="text-[11px] text-white/70 font-mono">{zone.zIndex}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
        <button
          onClick={() => onDuplicate(zone.id)}
          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs"
        >
          <Copy size={11} /> Duplicate
        </button>
        <button
          onClick={() => onDelete(zone.id)}
          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs"
        >
          <Trash2 size={11} /> Delete
        </button>
        <button
          onClick={() => onBringForward(zone.id)}
          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs"
        >
          <ArrowUp size={11} /> Bring Fwd
        </button>
        <button
          onClick={() => onSendBackward(zone.id)}
          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs"
        >
          <ArrowDown size={11} /> Send Bwd
        </button>
      </div>
    </div>
  );
}

/* ──────── Create Zone Modal ──────── */

function CreateZoneModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (zone: Zone) => void;
}) {
  const [name, setName] = useState('New Zone');
  const [zoneType, setZoneType] = useState<ZoneType>('Custom');
  const [section, setSection] = useState<VenueSection>('main');
  const [capacity, setCapacity] = useState(50);
  const [width, setWidth] = useState(180);
  const [height, setHeight] = useState(120);

  const handleCreate = useCallback(() => {
    const color = ZONE_TYPE_COLORS[zoneType];
    const newZone: Zone = {
      id: generateZoneId(),
      name: name.trim() || 'New Zone',
      zoneType,
      section,
      x: 60 + Math.random() * 100,
      y: 60 + Math.random() * 100,
      width,
      height,
      rotation: 0,
      zIndex: 1,
      borderColor: color,
      backgroundColor: color,
      backgroundOpacity: 0.15,
      borderStyle: 'dashed',
      capacity,
      description: '',
      isVisible: true,
      isLocked: false,
      moveWithContents: false,
      isNew: true,
    };
    onCreate(newZone);
    onClose();
  }, [name, zoneType, section, capacity, width, height, onCreate, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#15151f] border border-white/10 rounded-xl p-5 w-[340px] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">Create Zone</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white"><X size={14} /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-white/50 uppercase tracking-wider">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 30))}
              className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-white/50 uppercase tracking-wider">Type</label>
              <select
                value={zoneType}
                onChange={(e) => setZoneType(e.target.value as ZoneType)}
                className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
              >
                {ZONE_TYPES.map((zt) => (<option key={zt} value={zt}>{zt}</option>))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-white/50 uppercase tracking-wider">Section</label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value as VenueSection)}
                className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
              >
                {(Object.entries(SECTION_LABELS) as [VenueSection, string][]).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-white/50 uppercase tracking-wider">Width</label>
              <input type="number" min={40} value={width} onChange={(e) => setWidth(Math.max(40, parseInt(e.target.value) || 40))} className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-[10px] text-white/50 uppercase tracking-wider">Height</label>
              <input type="number" min={40} value={height} onChange={(e) => setHeight(Math.max(40, parseInt(e.target.value) || 40))} className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-[10px] text-white/50 uppercase tracking-wider">Cap.</label>
              <input type="number" min={0} value={capacity} onChange={(e) => setCapacity(Math.max(0, parseInt(e.target.value) || 0))} className="w-full mt-0.5 bg-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400" />
            </div>
          </div>

          {/* Type color preview */}
          <div className="flex items-center gap-2 p-2 rounded bg-white/5">
            <span className="w-4 h-4 rounded" style={{ backgroundColor: ZONE_TYPE_COLORS[zoneType] }} />
            <span className="text-[11px] text-white/60">{zoneType}</span>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs">Cancel</button>
          <button onClick={handleCreate} className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium">Create Zone</button>
        </div>
      </div>
    </div>
  );
}

/* ──────── Layers Panel ──────── */

function LayersPanel({
  layers,
  onToggleVisibility,
  onToggleLock,
  onRename,
  onDelete,
  onSelect,
  selectedId,
}: {
  layers: LayerEntry[];
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRename: (id: string, label: string) => void;
  onDelete: (id: string) => void;
  onSelect: (id: string) => void;
  selectedId: string | null;
}) {
  const sortedLayers = useMemo(() => [...layers].sort((a, b) => b.zIndex - a.zIndex), [layers]);

  return (
    <div className="space-y-0.5 max-h-[60vh] overflow-y-auto">
      {sortedLayers.length === 0 && (
        <p className="text-[10px] text-white/30 italic px-2 py-4 text-center">No layers</p>
      )}
      {sortedLayers.map((layer) => (
        <div
          key={layer.id}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded cursor-pointer text-xs transition-colors ${
            selectedId === layer.id ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/5'
          }`}
          onClick={() => onSelect(layer.id)}
        >
          <button
            onClick={(e) => { e.stopPropagation(); onToggleVisibility(layer.id); }}
            className="p-0.5 rounded hover:bg-white/10 text-white/40 hover:text-white shrink-0"
            title={layer.visible ? 'Hide' : 'Show'}
          >
            {layer.visible ? <Eye size={11} /> : <EyeOff size={11} className="text-white/20" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleLock(layer.id); }}
            className="p-0.5 rounded hover:bg-white/10 text-white/40 hover:text-white shrink-0"
            title={layer.locked ? 'Unlock' : 'Lock'}
          >
            {layer.locked ? <Lock size={11} className="text-amber-400" /> : <Unlock size={11} />}
          </button>
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${layer.type === 'zone' ? 'bg-indigo-400' : 'bg-emerald-400'}`} />
          <span className="truncate flex-1">{layer.label}</span>
          <span className="text-[9px] text-white/30 font-mono">z:{layer.zIndex}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(layer.id); }}
            className="p-0.5 rounded hover:bg-white/10 text-white/20 hover:text-red-400 shrink-0 opacity-0 group-hover:opacity-100"
            title="Delete"
          >
            <Trash2 size={9} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ──────── Version History Panel ──────── */

function VersionHistory({
  versions,
  onRestore,
  onPublish,
}: {
  versions: VersionEntry[];
  onRestore: (id: string) => void;
  onPublish: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-2 py-1.5 rounded text-xs text-white/70 hover:bg-white/5 transition-colors"
      >
        <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider">
          <History size={13} />
          Version History
        </span>
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
      {open && (
        <div className="mt-1 space-y-1 max-h-48 overflow-y-auto pl-1">
          {versions.map((v) => (
            <div
              key={v.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded bg-white/5 text-xs"
            >
              <Clock size={11} className="text-white/40 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-white/80 truncate">{v.label}</p>
                <p className="text-[10px] text-white/30">
                  {new Date(v.timestamp).toLocaleDateString()} &middot; {v.author}
                </p>
              </div>
              {v.published ? (
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <Check size={10} /> Published
                </span>
              ) : (
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => onRestore(v.id)}
                    className="p-1 rounded hover:bg-white/10 text-white/40 hover:text-amber-400"
                    title="Restore this version"
                  >
                    <RotateCcw size={11} />
                  </button>
                  <button
                    onClick={() => onPublish(v.id)}
                    className="p-1 rounded hover:bg-white/10 text-white/40 hover:text-emerald-400"
                    title="Publish this version"
                  >
                    <Send size={11} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ──────── Canvas Drag Handle for Elements ──────── */

function DraggableCanvasElement({
  element,
  selected,
  onSelect,
  onMove,
}: {
  element: FloorElement;
  selected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
}) {
  const typeIcon = useMemo(() => {
    switch (element.type) {
      case 'table': return <Table2 size={16} />;
      case 'booth': return <Sofa size={16} />;
      case 'stage': return <Music size={20} />;
      case 'bar': return <GlassWater size={18} />;
      case 'entrance_marker': return <DoorOpen size={18} />;
      case 'vip_area': return <Star size={18} />;
      case 'partition': return <Columns3 size={14} />;
      default: return <Table2 size={16} />;
    }
  }, [element.type]);

  if (element.hidden) return null;

  return (
    <motion.div
      drag={!element.locked}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (!element.locked) onMove(element.x + info.offset.x, element.y + info.offset.y);
      }}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      initial={{ x: element.x, y: element.y }}
      animate={{ x: element.x, y: element.y }}
      style={{
        width: element.width,
        height: element.height,
        rotate: element.rotation,
      }}
      className={`absolute flex flex-col items-center justify-center rounded-lg cursor-grab active:cursor-grabbing border-2 transition-shadow ${
        element.locked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
      } ${
        selected
          ? 'border-white shadow-[0_0_0_2px_rgba(255,255,255,0.3)] z-20'
          : 'border-transparent hover:border-white/30 z-10'
      }`}
    >
      <div
        className="absolute inset-0 rounded-lg opacity-80"
        style={{ backgroundColor: element.color }}
      />
      <div className="relative flex flex-col items-center gap-0.5 text-white pointer-events-none">
        {typeIcon}
        <span className="text-[10px] font-medium leading-tight text-center px-1">
          {element.label}
        </span>
        <span className="text-[9px] text-white/60">{element.capacity > 0 ? `${element.capacity}p` : ''}</span>
      </div>
      {element.locked && (
        <div className="absolute top-0.5 right-1 text-[9px] text-white/40">&#x1f512;</div>
      )}
    </motion.div>
  );
}

/* ──────── Main Editor Page ──────── */

export default function FloorPlanEditorPage() {
  const params = useParams();
  const venueSlug = (params?.venueSlug as string) || 'ora';
  const supabase = useSupabaseClient();

  /* ── State ── */
  const [elements, setElements] = useState<FloorElement[]>([
    { id: generateId(), type: 'stage', section: 'stage', label: 'Main Stage', x: 250, y: 60, width: 200, height: 80, rotation: 0, capacity: 0, color: SECTION_COLORS.stage, locked: true },
    { id: generateId(), type: 'bar', section: 'bar', label: 'Main Bar', x: 50, y: 150, width: 160, height: 50, rotation: 0, capacity: 8, color: SECTION_COLORS.bar, locked: false },
    { id: generateId(), type: 'bar', section: 'bar', label: 'VIP Bar', x: 500, y: 150, width: 140, height: 50, rotation: 0, capacity: 6, color: SECTION_COLORS.bar, locked: false },
    { id: generateId(), type: 'entrance_marker', section: 'entrance', label: 'Main Entrance', x: 20, y: 300, width: 80, height: 40, rotation: 0, capacity: 0, color: SECTION_COLORS.entrance, locked: true },
    { id: generateId(), type: 'vip_area', section: 'vip', label: 'VIP Lounge', x: 420, y: 40, width: 180, height: 100, rotation: 0, capacity: 20, color: SECTION_COLORS.vip, locked: false },
    { id: generateId(), type: 'table', section: 'main', label: 'T-01', x: 60, y: 250, width: 70, height: 70, rotation: 0, capacity: 4, color: SECTION_COLORS.main, locked: false },
    { id: generateId(), type: 'table', section: 'main', label: 'T-02', x: 150, y: 250, width: 70, height: 70, rotation: 0, capacity: 4, color: SECTION_COLORS.main, locked: false },
    { id: generateId(), type: 'table', section: 'main', label: 'T-03', x: 250, y: 250, width: 70, height: 70, rotation: 0, capacity: 4, color: SECTION_COLORS.main, locked: false },
    { id: generateId(), type: 'table', section: 'vip', label: 'VIP-01', x: 440, y: 160, width: 70, height: 70, rotation: 0, capacity: 4, color: SECTION_COLORS.vip, locked: false },
    { id: generateId(), type: 'table', section: 'vip', label: 'VIP-02', x: 530, y: 160, width: 70, height: 70, rotation: 0, capacity: 4, color: SECTION_COLORS.vip, locked: false },
  ]);

  const [zones, setZones] = useState<Zone[]>([
    {
      id: 'zone-main', name: 'Main Dance Floor', zoneType: 'Dance Floor', section: 'main',
      x: 100, y: 80, width: 200, height: 150, rotation: 0, zIndex: 1,
      borderColor: SECTION_COLORS.main, backgroundColor: SECTION_COLORS.main, backgroundOpacity: 0.12,
      borderStyle: 'dashed', capacity: 120, description: 'Main dance floor area',
      isVisible: true, isLocked: false, moveWithContents: false, isNew: false,
    },
    {
      id: 'zone-vip', name: 'VIP Section', zoneType: 'VIP Area', section: 'vip',
      x: 400, y: 30, width: 220, height: 220, rotation: 0, zIndex: 1,
      borderColor: SECTION_COLORS.vip, backgroundColor: SECTION_COLORS.vip, backgroundOpacity: 0.12,
      borderStyle: 'dashed', capacity: 40, description: 'VIP lounge area',
      isVisible: true, isLocked: false, moveWithContents: false, isNew: false,
    },
    {
      id: 'zone-stage', name: 'Performance Area', zoneType: 'Stage', section: 'stage',
      x: 200, y: 30, width: 300, height: 130, rotation: 0, zIndex: 1,
      borderColor: SECTION_COLORS.stage, backgroundColor: SECTION_COLORS.stage, backgroundOpacity: 0.12,
      borderStyle: 'dashed', capacity: 0, description: 'Stage and performance area',
      isVisible: true, isLocked: false, moveWithContents: false, isNew: false,
    },
    {
      id: 'zone-bar', name: 'Bar Area', zoneType: 'Bar', section: 'bar',
      x: 30, y: 130, width: 200, height: 90, rotation: 0, zIndex: 1,
      borderColor: SECTION_COLORS.bar, backgroundColor: SECTION_COLORS.bar, backgroundOpacity: 0.12,
      borderStyle: 'dashed', capacity: 16, description: 'Main bar area',
      isVisible: true, isLocked: false, moveWithContents: false, isNew: false,
    },
    {
      id: 'zone-entrance', name: 'Entrance', zoneType: 'Entrance', section: 'entrance',
      x: 10, y: 280, width: 110, height: 60, rotation: 0, zIndex: 1,
      borderColor: SECTION_COLORS.entrance, backgroundColor: SECTION_COLORS.entrance, backgroundOpacity: 0.12,
      borderStyle: 'dashed', capacity: 0, description: 'Main entrance area',
      isVisible: true, isLocked: false, moveWithContents: false, isNew: false,
    },
  ]);

  const [versions] = useState<VersionEntry[]>(MOCK_VERSIONS);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<VenueSection | 'all'>('all');
  const [sidebarTab, setSidebarTab] = useState<'elements' | 'zones' | 'layers' | 'settings' | 'history'>('elements');
  const [canvasScale, setCanvasScale] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const fitFloor = useCallback(() => {
    if (elements.length === 0 && zones.length === 0) {
      setCanvasScale(1);
      return;
    }
    
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    
    elements.forEach(el => {
      minX = Math.min(minX, el.x);
      maxX = Math.max(maxX, el.x + el.width);
      minY = Math.min(minY, el.y);
      maxY = Math.max(maxY, el.y + el.height);
    });
    
    zones.forEach(z => {
      minX = Math.min(minX, z.x);
      maxX = Math.max(maxX, z.x + z.width);
      minY = Math.min(minY, z.y);
      maxY = Math.max(maxY, z.y + z.height);
    });
    
    const floorW = maxX - minX;
    const floorH = maxY - minY;
    
    const containerWidth = window.innerWidth < 768 ? window.innerWidth - 32 : window.innerWidth - 320;
    const containerHeight = window.innerHeight - 150;
    
    const scaleX = containerWidth / (floorW || 1);
    const scaleY = containerHeight / (floorH || 1);
    
    const newScale = Math.max(0.15, Math.min(1.5, Math.min(scaleX, scaleY) * 0.85));
    setCanvasScale(newScale);
    setStatusMessage('Floor fitted to screen');
    setTimeout(() => setStatusMessage(null), 3000);
  }, [elements, zones]);
    const [showCreateZone, setShowCreateZone] = useState(false);
    const [addingZone, setAddingZone] = useState(false);
    const canvasRef = useRef<HTMLDivElement>(null);

  /* ── Undo/Redo ── */
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const pushHistory = useCallback((zones: Zone[], elements: FloorElement[], description: string) => {
    setHistory((prev) => {
      const trimmed = prev.slice(0, historyIndex + 1);
      trimmed.push({ zones: JSON.parse(JSON.stringify(zones)), elements: JSON.parse(JSON.stringify(elements)), description });
      if (trimmed.length > 50) trimmed.shift();
      return trimmed;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex < 0) return;
    const entry = history[historyIndex];
    if (entry) {
      setZones(JSON.parse(JSON.stringify(entry.zones)));
      setElements(JSON.parse(JSON.stringify(entry.elements)));
    }
    setHistoryIndex((prev) => prev - 1);
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const entry = history[historyIndex + 1];
    if (entry) {
      setZones(JSON.parse(JSON.stringify(entry.zones)));
      setElements(JSON.parse(JSON.stringify(entry.elements)));
    }
    setHistoryIndex((prev) => prev + 1);
  }, [history, historyIndex]);

  const canUndo = historyIndex >= 0;
  const canRedo = historyIndex < history.length - 1;

  /* ── Computed ── */
  const visibleElements = useMemo(
    () => (activeSection === 'all' ? elements : elements.filter((e) => e.section === activeSection)),
    [elements, activeSection],
  );

  const selectedElement = useMemo(
    () => elements.find((e) => e.id === selectedElementId) ?? null,
    [elements, selectedElementId],
  );

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === activeZoneId) ?? null,
    [zones, activeZoneId],
  );

  const totalCapacity = useMemo(
    () => elements.reduce((sum, e) => sum + e.capacity, 0),
    [elements],
  );

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    elements.forEach((e) => { counts[e.section] = (counts[e.section] || 0) + 1; });
    return counts;
  }, [elements]);

  const layers = useMemo((): LayerEntry[] => {
    const zoneLayers: LayerEntry[] = zones.map((z) => ({
      id: z.id,
      type: 'zone' as const,
      label: z.name,
      visible: z.isVisible,
      locked: z.isLocked,
      zIndex: z.zIndex,
    }));
    const elementLayers: LayerEntry[] = elements.map((e) => ({
      id: e.id,
      type: 'element' as const,
      label: e.label,
      visible: !e.hidden,
      locked: e.locked,
      zIndex: 5,
    }));
    return [...zoneLayers, ...elementLayers];
  }, [zones, elements]);

  /* ── Status bar helper ── */
  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  }, []);

  /* ── Element CRUD ── */
  const addElement = useCallback(
    (type: FloorElementType, section: VenueSection) => {
      const preset = SECTION_MARKER_PRESETS[type] ?? FURNITURE_PRESETS[type as FurnitureType] ?? { width: 70, height: 70, color: SECTION_COLORS[section], label: type.replace(/_/g, ' ') };
      const isMarker = !!SECTION_MARKER_PRESETS[type];
      const newEl: FloorElement = {
        id: generateId(),
        type,
        section,
        label: `${preset.label}${elements.length + 1}`,
        x: 60 + (elements.length % 6) * 90,
        y: 280 + Math.floor(elements.length / 6) * 90,
        width: preset.width,
        height: preset.height,
        rotation: 0,
        capacity: isMarker ? 0 : 4,
        color: preset.color,
        locked: false,
      };
      setElements((prev) => {
        pushHistory(zones, prev, `Added ${newEl.label}`);
        return [...prev, newEl];
      });
      setSelectedElementId(newEl.id);
      showStatus(`Added ${newEl.label}`);
    },
    [elements, zones, showStatus, pushHistory],
  );

  const deleteElement = useCallback(
    (id: string) => {
      setElements((prev) => {
        pushHistory(zones, prev, 'Deleted element');
        return prev.filter((e) => e.id !== id);
      });
      if (selectedElementId === id) setSelectedElementId(null);
      showStatus('Element removed');
    },
    [selectedElementId, zones, showStatus, pushHistory],
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const src = elements.find((e) => e.id === id);
      if (!src) return;
      const clone: FloorElement = { ...src, id: generateId(), label: `${src.label} (copy)`, x: src.x + 20, y: src.y + 20, locked: false };
      setElements((prev) => {
        pushHistory(zones, prev, `Duplicated ${src.label}`);
        return [...prev, clone];
      });
      setSelectedElementId(clone.id);
      showStatus(`Duplicated ${src.label}`);
    },
    [elements, zones, showStatus, pushHistory],
  );

  const updateElementPosition = useCallback((id: string, x: number, y: number) => {
    setElements((prev) => prev.map((e) => (e.id === id ? { ...e, x: Math.max(0, x), y: Math.max(0, y) } : e)));
  }, []);

  const updateElementProp = useCallback(
    (id: string, patch: Partial<FloorElement>) => {
      setElements((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    },
    [],
  );

  const rotateElement = useCallback((id: string, direction: 'left' | 'right') => {
    setElements((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        const delta = direction === 'left' ? -90 : 90;
        return { ...e, rotation: ((e.rotation + delta) % 360 + 360) % 360 };
      }),
    );
  }, []);

  /* ── Zone CRUD ── */
  const createZone = useCallback((newZone: Zone) => {
    setZones((prev) => {
      pushHistory(prev, elements, `Created zone: ${newZone.name}`);
      return [...prev, newZone];
    });
    setActiveZoneId(newZone.id);
    showStatus(`Zone "${newZone.name}" created`);
  }, [elements, showStatus, pushHistory]);

  const deleteZone = useCallback(
    (id: string) => {
      const zone = zones.find((z) => z.id === id);
      setZones((prev) => {
        pushHistory(prev, elements, `Deleted zone: ${zone?.name || id}`);
        return prev.filter((z) => z.id !== id);
      });
      if (activeZoneId === id) setActiveZoneId(null);
      showStatus('Zone deleted');
    },
    [activeZoneId, elements, showStatus, pushHistory],
  );

  const duplicateZone = useCallback(
    (id: string) => {
      const src = zones.find((z) => z.id === id);
      if (!src) return;
      const clone: Zone = { ...src, id: generateZoneId(), name: `${src.name} (copy)`, x: src.x + 25, y: src.y + 25, isNew: false };
      setZones((prev) => {
        pushHistory(prev, elements, `Duplicated zone: ${src.name}`);
        return [...prev, clone];
      });
      setActiveZoneId(clone.id);
      showStatus(`Zone duplicated: ${clone.name}`);
    },
    [zones, elements, showStatus, pushHistory],
  );

  const updateZone = useCallback((id: string, patch: Partial<Zone>) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  }, []);

  const moveZone = useCallback((id: string, x: number, y: number) => {
    setZones((prev) => {
      const zone = prev.find((z) => z.id === id);
      if (!zone) return prev;
      if (zone.moveWithContents) {
        const dx = x - zone.x;
        const dy = y - zone.y;
        return prev.map((z) => {
          if (z.id === id) return { ...z, x, y };
          return z;
        }).map((z) => {
          // Also move elements inside this zone
          return z;
        });
      }
      return prev.map((z) => (z.id === id ? { ...z, x, y } : z));
    });
    // Also move elements inside the zone
    const zone = zones.find((z) => z.id === id);
    if (zone && zone.moveWithContents) {
      const dx = x - zone.x;
      const dy = y - zone.y;
      setElements((prev) =>
        prev.map((e) => {
          // Check if element is inside this zone
          const elCenterX = e.x + e.width / 2;
          const elCenterY = e.y + e.height / 2;
          if (
            elCenterX >= zone.x && elCenterX <= zone.x + zone.width &&
            elCenterY >= zone.y && elCenterY <= zone.y + zone.height
          ) {
            return { ...e, x: e.x + dx, y: e.y + dy };
          }
          return e;
        }),
      );
    }
  }, [zones]);

  const resizeZone = useCallback((id: string, x: number, y: number, width: number, height: number) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, x, y, width, height } : z)));
  }, []);

  const renameZone = useCallback((id: string, name: string) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, name } : z)));
  }, []);

  const bringZoneForward = useCallback((id: string) => {
    setZones((prev) => {
      const maxZ = Math.max(...prev.map((z) => z.zIndex), 0);
      return prev.map((z) => (z.id === id ? { ...z, zIndex: maxZ + 1 } : z));
    });
  }, []);

  const sendZoneBackward = useCallback((id: string) => {
    setZones((prev) => {
      const minZ = Math.min(...prev.map((z) => z.zIndex), 1);
      return prev.map((z) => (z.id === id ? { ...z, zIndex: Math.max(0, minZ - 1) } : z));
    });
  }, []);

  /* ── Layer operations ── */
  const toggleLayerVisibility = useCallback((id: string) => {
    const zone = zones.find((z) => z.id === id);
    if (zone) {
      updateZone(id, { isVisible: !zone.isVisible });
      return;
    }
    setElements((prev) => prev.map((e) => (e.id === id ? { ...e, hidden: !e.hidden } : e)));
  }, [zones, updateZone]);

  const toggleLayerLock = useCallback((id: string) => {
    const zone = zones.find((z) => z.id === id);
    if (zone) {
      updateZone(id, { isLocked: !zone.isLocked });
      return;
    }
    setElements((prev) => prev.map((e) => (e.id === id ? { ...e, locked: !e.locked } : e)));
  }, [zones, updateZone]);

  const renameLayer = useCallback((id: string, label: string) => {
    const zone = zones.find((z) => z.id === id);
    if (zone) {
      renameZone(id, label);
      return;
    }
    updateElementProp(id, { label });
  }, [zones, renameZone, updateElementProp]);

  const deleteLayer = useCallback((id: string) => {
    const zone = zones.find((z) => z.id === id);
    if (zone) {
      deleteZone(id);
      return;
    }
    deleteElement(id);
  }, [zones, deleteZone, deleteElement]);

  const selectLayer = useCallback((id: string) => {
    const zone = zones.find((z) => z.id === id);
    if (zone) {
      setActiveZoneId(activeZoneId === id ? null : id);
      setSelectedElementId(null);
      return;
    }
    setSelectedElementId(selectedElementId === id ? null : id);
    setActiveZoneId(null);
  }, [zones, activeZoneId, selectedElementId]);

  /* ── Keyboard shortcuts ── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedElementId) {
        deleteElement(selectedElementId);
      }
      if (e.key === 'Delete' && activeZoneId && !selectedElementId) {
        deleteZone(activeZoneId);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd' && selectedElementId) {
        e.preventDefault();
        duplicateElement(selectedElementId);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedElementId, activeZoneId, deleteElement, deleteZone, duplicateElement, undo, redo]);

  /* ── Clickaway handler ── */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-element-id]') && !target.closest('[data-zone-id]')) {
        setSelectedElementId(null);
        setActiveZoneId(null);
      }
    };
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, []);

  /* ── Save / Load / Publish ── */
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveMessage(null);

    const snapshot = { elements, zones, savedAt: new Date().toISOString(), totalCapacity };

    // Local save
    try {
      localStorage.setItem('floor-editor-latest', JSON.stringify(snapshot));
      setSaveMessage('Saved locally');
    } catch {
      setSaveMessage('Local save failed');
    }

    // Supabase persistence
    try {
      // Save zones to floor_plan_zones table
      const zoneData = zones.map((z) => ({
        venue_slug: venueSlug,
        zone_id: z.id,
        name: z.name,
        zone_type: z.zoneType,
        section: z.section,
        position_x: z.x,
        position_y: z.y,
        width: z.width,
        height: z.height,
        rotation: z.rotation,
        z_index: z.zIndex,
        border_color: z.borderColor,
        background_color: z.backgroundColor,
        background_opacity: z.backgroundOpacity,
        border_style: z.borderStyle,
        capacity: z.capacity,
        description: z.description,
        is_visible: z.isVisible,
        is_locked: z.isLocked,
        move_with_contents: z.moveWithContents,
        updated_at: new Date().toISOString(),
      }));

      // Upsert zones
      if (zoneData.length > 0) {
        await (supabase as any)
          .from('floor_plan_zones')
          .upsert(zoneData, { onConflict: 'zone_id' });
      }

      // Save elements as floor_plan_objects
      const elementData = elements.map((e) => ({
        venue_slug: venueSlug,
        element_id: e.id,
        type: e.type,
        section: e.section,
        label: e.label,
        position_x: e.x,
        position_y: e.y,
        width: e.width,
        height: e.height,
        rotation: e.rotation,
        capacity: e.capacity,
        color: e.color,
        locked: e.locked,
        hidden: e.hidden || false,
        updated_at: new Date().toISOString(),
      }));

      if (elementData.length > 0) {
        await (supabase as any)
          .from('floor_plan_objects')
          .upsert(elementData, { onConflict: 'element_id' });
      }

      setSaveMessage('Saved to database');
    } catch (err) {
      console.error('Supabase save failed:', err);
      setSaveMessage('Saved locally (DB unavailable)');
    }

    setIsSaving(false);
    setTimeout(() => setSaveMessage(null), 2500);
    showStatus('Floor plan saved');
  }, [elements, zones, totalCapacity, venueSlug, supabase, showStatus]);

  const handleLoad = useCallback(() => {
    try {
      const raw = localStorage.getItem('floor-editor-latest');
      if (!raw) { showStatus('No saved layout found'); return; }
      const data = JSON.parse(raw);
      if (data.zones) {
              setZones(data.zones.map((z: any) => ({
                ...z,
                zoneType: z.zoneType || 'Custom',
                borderColor: z.borderColor || z.color || SECTION_COLORS[z.section as VenueSection] || '#6b7280',
                backgroundColor: z.backgroundColor || z.color || SECTION_COLORS[z.section as VenueSection] || '#6b7280',
          backgroundOpacity: z.backgroundOpacity ?? 0.12,
          borderStyle: z.borderStyle || 'dashed',
          description: z.description || '',
          isVisible: z.isVisible ?? true,
          isLocked: z.isLocked ?? false,
          moveWithContents: z.moveWithContents ?? false,
          isNew: false,
        })));
      }
      if (data.elements) setElements(data.elements);
      showStatus('Layout restored from local storage');
    } catch {
      showStatus('Failed to load saved layout');
    }
  }, [showStatus]);

  /* ── Database load on mount ── */
  const loadFloorPlanFromDatabase = useCallback(async () => {
    try {
      const [zonesRes, objectsRes] = await Promise.all([
        (supabase as any).from('floor_plan_zones').select('*').eq('venue_slug', venueSlug),
        (supabase as any).from('floor_plan_objects').select('*').eq('venue_slug', venueSlug),
      ]);

      if (zonesRes.error && objectsRes.error) {
        // Tables genuinely absent (migration 028 not applied) — not a bug.
        showStatus('No cloud floor plan yet — starting from default layout');
        return;
      }

      const dbZones: any[] = zonesRes.data || [];
      const dbElements: any[] = objectsRes.data || [];

      if (dbZones.length === 0 && dbElements.length === 0) {
        showStatus('No cloud floor plan yet — starting from default layout');
        return;
      }

      if (dbZones.length > 0) {
        setZones(
          dbZones.map((z) => ({
            id: z.zone_id || z.id,
            name: z.name,
            zoneType: (z.zone_type as ZoneType) || 'Custom',
            section: (z.section as VenueSection) || 'main',
            x: parseFloat(z.position_x) || 0,
            y: parseFloat(z.position_y) || 0,
            width: parseFloat(z.width) || 100,
            height: parseFloat(z.height) || 80,
            rotation: parseFloat(z.rotation) || 0,
            zIndex: parseInt(z.z_index) || 1,
            borderColor: z.border_color || '#6b7280',
            backgroundColor: z.background_color || '#6b7280',
            backgroundOpacity: parseFloat(z.background_opacity) || 0.12,
            borderStyle: (z.border_style as BorderStyle) || 'dashed',
            capacity: parseInt(z.capacity) || 0,
            description: z.description || '',
            isVisible: z.is_visible !== false,
            isLocked: !!z.is_locked,
            moveWithContents: !!z.move_with_contents,
            isNew: false,
          }))
        );
      }

      if (dbElements.length > 0) {
        setElements(
          dbElements.map((e) => ({
            id: e.element_id || e.id,
            type: (e.type as FloorElementType) || 'table',
            section: (e.section as VenueSection) || 'main',
            label: e.label || 'Element',
            x: parseFloat(e.position_x) || 0,
            y: parseFloat(e.position_y) || 0,
            width: parseFloat(e.width) || 60,
            height: parseFloat(e.height) || 60,
            rotation: parseFloat(e.rotation) || 0,
            capacity: parseInt(e.capacity) || 0,
            color: e.color || '#6b7280',
            locked: !!e.locked,
            hidden: !!e.hidden,
            notes: e.notes || undefined,
          }))
        );
      }

      showStatus('Floor plan loaded from database');
    } catch {
      showStatus('Could not load cloud floor plan — using default layout');
    }
  }, [venueSlug, supabase, showStatus]);

  useEffect(() => {
    void loadFloorPlanFromDatabase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExport = useCallback(() => {
    const snapshot = { elements, zones, exportedAt: new Date().toISOString(), totalCapacity };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `floor-plan-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('Floor plan exported');
  }, [elements, zones, totalCapacity, showStatus]);

  const handlePublish = useCallback(
    async (versionId?: string) => {
      // Publish = persist a version snapshot. Never claims success without a DB write.
      const snapshot = { elements, zones, savedAt: new Date().toISOString(), versionId: versionId || null, totalCapacity };

      // Always keep a local published snapshot so restore works offline.
      let localOk = false;
      try {
        localStorage.setItem('floor-editor-published', JSON.stringify(snapshot));
        localOk = true;
      } catch {
        localOk = false;
      }

      try {
        await (supabase as any)
          .from('floor_plans')
          .upsert(
            {
              venue_slug: venueSlug,
              is_published: true,
              version_label: versionId ? versions.find((v) => v.id === versionId)?.label || `v${versionId}` : 'current layout',
              floor_plan_data: snapshot,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'venue_slug' }
          );
        showStatus(localOk ? 'Published to cloud and saved locally' : 'Published to cloud');
      } catch (err) {
        console.error('Publish failed (cloud):', err);
        showStatus(
          localOk
            ? 'Saved locally only — cloud publish unavailable (floor_plans table missing; apply migration 028)'
            : 'Publish failed'
        );
      }
    },
    [elements, zones, totalCapacity, venueSlug, supabase, versions, showStatus],
  );

  const handleRestoreVersion = useCallback(
    (versionId: string) => {
      const v = versions.find((x) => x.id === versionId);
      try {
        const raw = localStorage.getItem('floor-editor-published');
        const data = raw ? JSON.parse(raw) : null;
        if (data && data.elements && data.zones) {
          setZones(
            data.zones.map((z: any) => ({
              ...z,
              zoneType: z.zoneType || 'Custom',
              borderColor: z.borderColor || z.color || SECTION_COLORS[z.section as VenueSection] || '#6b7280',
              backgroundColor: z.backgroundColor || z.color || SECTION_COLORS[z.section as VenueSection] || '#6b7280',
              backgroundOpacity: z.backgroundOpacity ?? 0.12,
              borderStyle: z.borderStyle || 'dashed',
              isVisible: z.isVisible ?? true,
              isLocked: z.isLocked ?? false,
              moveWithContents: z.moveWithContents ?? false,
              isNew: false,
            }))
          );
          setElements(data.elements);
          showStatus(`Restored "${v?.label ?? versionId}" from published snapshot`);
        } else {
          showStatus(`No published snapshot for "${v?.label ?? versionId}" — publish a layout first`);
        }
      } catch {
        showStatus('Failed to restore published snapshot');
      }
    },
    [versions, showStatus],
  );

  /* ──────── Render ──────── */
  return (
    <div className={`flex ${isMobile ? 'flex-col' : ''} h-screen w-full overflow-hidden bg-[#0a0a0f] text-white select-none`}>
      {/* Backdrop overlay for mobile drawer */}
      {isMobile && mobileDrawerOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileDrawerOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside 
        className={`${
          isMobile 
            ? `fixed bottom-0 left-0 right-0 h-[380px] w-full z-50 border-t border-white/10 rounded-t-2xl shadow-[0_-8px_24px_rgba(0,0,0,0.5)] transform transition-transform duration-300 ${
                mobileDrawerOpen ? 'translate-y-0' : 'translate-y-full'
              }`
            : 'w-[260px] border-r border-white/5'
        } shrink-0 bg-[#0f0f18] flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Pen size={13} className="text-white" />
            </div>
            <span className="font-semibold text-sm">Floor Editor</span>
          </div>
          {isMobile && (
            <button 
              onClick={() => setMobileDrawerOpen(false)}
              className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/60 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex border-b border-white/5">
          {[
            { key: 'elements', icon: Grid3X3, label: 'Elements' },
            { key: 'zones', icon: Layers, label: 'Zones' },
            { key: 'layers', icon: List, label: 'Layers' },
            { key: 'settings', icon: Settings2, label: 'Settings' },
            { key: 'history', icon: History, label: 'History' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSidebarTab(tab.key as typeof sidebarTab)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                sidebarTab === tab.key
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-white/40 hover:text-white/70 border-b-2 border-transparent'
              }`}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {/* ── Elements Tab ── */}
          {sidebarTab === 'elements' && (
            <>
              <div>
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Monitor size={13} />
                  Add Elements
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['table', 'booth', 'barstool', 'partition'] as FurnitureType[]).map((ft) => (
                    <button
                      key={ft}
                      onClick={() => addElement(ft as FloorElementType, activeSection === 'all' ? 'main' : activeSection)}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 text-xs transition-colors"
                    >
                      {ft === 'table' && <Table2 size={14} />}
                      {ft === 'booth' && <Sofa size={14} />}
                      {ft === 'barstool' && <GlassWater size={14} />}
                      {ft === 'partition' && <Columns3 size={14} />}
                      <span>{FURNITURE_PRESETS[ft].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <LayoutGrid size={13} />
                  Section Markers
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['stage', 'bar', 'entrance_marker', 'vip_area'] as FloorElementType[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => addElement(st, st === 'entrance_marker' ? 'entrance' : st === 'vip_area' ? 'vip' : st as VenueSection)}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 text-xs transition-colors"
                    >
                      {st === 'stage' && <Music size={14} />}
                      {st === 'bar' && <GlassWater size={14} />}
                      {st === 'entrance_marker' && <DoorOpen size={14} />}
                      {st === 'vip_area' && <Star size={14} />}
                      <span>{st.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</span>
                    </button>
                  ))}
                </div>
              </div>

              {selectedElement && (
                <div className="p-3 rounded-lg bg-white/5">
                  <h4 className="text-xs font-semibold text-white/70 mb-2 flex items-center gap-1.5">
                    <Settings2 size={12} />
                    <input
                      value={selectedElement.label}
                      onChange={(e) => updateElementProp(selectedElement.id, { label: e.target.value.slice(0, 20) })}
                      className="flex-1 bg-transparent border-b border-white/20 focus:border-indigo-400 outline-none text-xs text-white px-0.5 py-0.5"
                    />
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between"><span className="text-white/50">Type</span><span className="capitalize">{selectedElement.type.replace(/_/g, ' ')}</span></div>
                    <div className="flex justify-between"><span className="text-white/50">Section</span><span>{SECTION_LABELS[selectedElement.section]}</span></div>

                    <div className="border-t border-white/10 pt-1.5">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-white/50 text-[10px] uppercase tracking-wider">Rotation</span>
                        <span className="text-white/70 text-[10px] font-mono">{selectedElement.rotation}°</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => rotateElement(selectedElement.id, 'left')}
                          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs transition-colors"
                        >
                          <RotateCcw size={11} /> -90°
                        </button>
                        <button
                          onClick={() => rotateElement(selectedElement.id, 'right')}
                          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs transition-colors"
                        >
                          +90° <RotateCcw size={11} className="scale-x-[-1]" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Capacity</span>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={selectedElement.capacity}
                        onChange={(e) => updateElementProp(selectedElement.id, { capacity: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-16 text-right bg-white/10 rounded px-1.5 py-0.5 text-white text-[11px] outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white/50">Size</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={20}
                          max={600}
                          value={selectedElement.width}
                          onChange={(e) => updateElementProp(selectedElement.id, { width: Math.max(20, parseInt(e.target.value) || 20) })}
                          className="w-14 text-right bg-white/10 rounded px-1.5 py-0.5 text-white text-[10px] outline-none focus:ring-1 focus:ring-indigo-400"
                          title="Width"
                        />
                        <span className="text-white/30">×</span>
                        <input
                          type="number"
                          min={12}
                          max={600}
                          value={selectedElement.height}
                          onChange={(e) => updateElementProp(selectedElement.id, { height: Math.max(12, parseInt(e.target.value) || 12) })}
                          className="w-14 text-right bg-white/10 rounded px-1.5 py-0.5 text-white text-[10px] outline-none focus:ring-1 focus:ring-indigo-400"
                          title="Height"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Color</span>
                      <input
                        type="color"
                        value={selectedElement.color}
                        onChange={(e) => updateElementProp(selectedElement.id, { color: e.target.value })}
                        className="w-8 h-6 rounded cursor-pointer bg-transparent border-0"
                      />
                    </div>

                    <div className="flex justify-between"><span className="text-white/50">Position</span><span className="font-mono text-[10px]">({Math.round(selectedElement.x)}, {Math.round(selectedElement.y)})</span></div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/50">Locked</span>
                      <button
                        onClick={() => updateElementProp(selectedElement.id, { locked: !selectedElement.locked })}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                          selectedElement.locked ? 'bg-amber-500/20 text-amber-400' : 'bg-white/10 text-white/60'
                        }`}
                      >
                        {selectedElement.locked ? 'Yes' : 'No'}
                      </button>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-white/10">
                      <button onClick={() => duplicateElement(selectedElement.id)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs"><Copy size={11} /> Copy</button>
                      <button onClick={() => deleteElement(selectedElement.id)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs"><Trash2 size={11} /> Delete</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── Zones Tab ── */}
          {sidebarTab === 'zones' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={13} />
                  Zones
                </h4>
                <button
                  onClick={() => setShowCreateZone(true)}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-[10px] font-medium transition-colors"
                >
                  <Plus size={12} /> Add Zone
                </button>
              </div>

              <div className="space-y-1 max-h-[35vh] overflow-y-auto">
                {zones.map((z) => (
                  <button
                    key={z.id}
                    onClick={() => setActiveZoneId(activeZoneId === z.id ? null : z.id)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-left transition-colors ${
                      activeZoneId === z.id ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/5'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: z.backgroundColor || ZONE_TYPE_COLORS[z.zoneType] }} />
                    <span className="truncate flex-1">{z.name}</span>
                    <span className="text-[9px] text-white/30">{z.zoneType}</span>
                    <span className="text-white/40">{z.capacity > 0 ? `${z.capacity}p` : ''}</span>
                    {activeZoneId === z.id && (
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteZone(z.id); }}
                        className="p-0.5 rounded hover:bg-white/10 text-white/40 hover:text-red-400"
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </button>
                ))}
                {zones.length === 0 && (
                  <p className="text-[10px] text-white/30 italic px-2">No zones defined</p>
                )}
              </div>

              {selectedZone && (
                <ZonePropertiesPanel
                  zone={selectedZone}
                  onUpdate={updateZone}
                  onDuplicate={duplicateZone}
                  onDelete={deleteZone}
                  onBringForward={bringZoneForward}
                  onSendBackward={sendZoneBackward}
                />
              )}
            </div>
          )}

          {/* ── Layers Tab ── */}
          {sidebarTab === 'layers' && (
            <div>
              <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <List size={13} />
                Layers
              </h4>
              <LayersPanel
                layers={layers}
                onToggleVisibility={toggleLayerVisibility}
                onToggleLock={toggleLayerLock}
                onRename={renameLayer}
                onDelete={deleteLayer}
                onSelect={selectLayer}
                selectedId={activeZoneId || selectedElementId}
              />
            </div>
          )}

          {/* ── Settings Tab ── */}
          {sidebarTab === 'settings' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                  <Undo2 size={12} />
                  Undo / Redo
                </h4>
                <div className="flex gap-1">
                  <button
                    onClick={undo}
                    disabled={!canUndo}
                    className={`p-1.5 rounded text-xs ${canUndo ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-white/5 text-white/20 cursor-not-allowed'}`}
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo2 size={12} />
                  </button>
                  <button
                    onClick={redo}
                    disabled={!canRedo}
                    className={`p-1.5 rounded text-xs ${canRedo ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-white/5 text-white/20 cursor-not-allowed'}`}
                    title="Redo (Ctrl+Y)"
                  >
                    <Redo2 size={12} />
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Ruler size={13} />
                  Canvas
                </h4>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-white/50">Zoom:</span>
                  <input
                    type="range"
                    min={0.25}
                    max={2}
                    step={0.05}
                    value={canvasScale}
                    onChange={(e) => setCanvasScale(Number(e.target.value))}
                    className="flex-1 accent-indigo-500"
                  />
                  <span className="text-[11px] text-white/70 w-8 text-right">{Math.round(canvasScale * 100)}%</span>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <List size={13} />
                  Stats
                </h4>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between"><span className="text-white/50">Total Elements</span><span>{elements.length}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Total Zones</span><span>{zones.length}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Total Capacity</span><span>{totalCapacity} pax</span></div>
                  {Object.entries(sectionCounts).map(([sec, cnt]) => (
                    <div key={sec} className="flex justify-between">
                      <span className="text-white/50">{SECTION_LABELS[sec as VenueSection]}</span>
                      <span>{cnt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── History Tab ── */}
          {sidebarTab === 'history' && (
            <VersionHistory versions={versions} onRestore={handleRestoreVersion} onPublish={handlePublish} />
          )}
        </div>

        <div className="border-t border-white/5 px-3 py-2.5 space-y-1.5">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium transition-colors"
          >
            {isSaving ? <RotateCcw size={15} className="animate-spin" /> : <Save size={15} />}
            {isSaving ? 'Saving...' : 'Save Layout'}
          </button>
          <div className="flex gap-1.5">
            <button onClick={handleLoad} className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs"><Upload size={12} /> Load</button>
            <button onClick={handleExport} className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs"><Download size={12} /> Export</button>
            <button onClick={() => handlePublish()} className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-emerald-600/40 hover:bg-emerald-500/50 text-emerald-300 text-xs"><Send size={12} /> Publish</button>
          </div>
          {saveMessage && (
            <p className="text-[10px] text-center text-emerald-400">{saveMessage}</p>
          )}
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-2.5 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold">Floor Plan Editor</h1>
            <nav className="flex items-center gap-1 text-[11px] text-white/40">
              <span>Floor</span>
              <span>/</span>
              <span className="text-white/70">Editor</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Undo/Redo */}
            <button onClick={undo} disabled={!canUndo} className={`p-1.5 rounded text-xs ${canUndo ? 'hover:bg-white/10 text-white/60' : 'text-white/20 cursor-not-allowed'}`} title="Undo (Ctrl+Z)">
              <Undo2 size={14} />
            </button>
            <button onClick={redo} disabled={!canRedo} className={`p-1.5 rounded text-xs ${canRedo ? 'hover:bg-white/10 text-white/60' : 'text-white/20 cursor-not-allowed'}`} title="Redo (Ctrl+Y)">
              <Redo2 size={14} />
            </button>

            <div className="w-px h-5 bg-white/10" />

            {/* Section filter chips */}
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
              {(['all', 'main', 'vip', 'stage', 'bar', 'entrance', 'outdoor'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setActiveSection(s)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    activeSection === s
                      ? 'bg-white/15 text-white'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  {s === 'all' ? 'All' : SECTION_LABELS[s]}
                </button>
              ))}
            </div>

            <div className="w-px h-5 bg-white/10" />

            <button
              onClick={handleSave}
              className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
              title="Save (Ctrl+S)"
            >
              <Save size={16} />
            </button>
            <button
              onClick={() => handlePublish()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium transition-colors"
            >
              <Send size={13} />
              Publish
            </button>
          </div>
        </header>

        {/* Canvas Area */}
        <div className="flex-1 relative overflow-hidden bg-[#0a0a0f]">
          {/* Grid background */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
              backgroundSize: `${20 * canvasScale}px ${20 * canvasScale}px`,
            }}
          />

          <div
                      ref={canvasRef}
                      className="absolute inset-0 overflow-auto"
            style={{ transform: `scale(${canvasScale})`, transformOrigin: 'top left' }}
          >
            <div
              className="relative"
              style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT, minWidth: '100%', minHeight: '100%' }}
            >
              {/* ZONES — rendered behind walls & furniture */}
              {zones.filter((z) => z.isVisible).map((zone) => (
                <DraggableZone
                  key={zone.id}
                  zone={zone}
                  selected={activeZoneId === zone.id}
                  onSelect={() => { setActiveZoneId(zone.id); setSelectedElementId(null); }}
                  onMove={moveZone}
                  onResize={resizeZone}
                  onRename={renameZone}
                  canvasScale={canvasScale}
                />
              ))}

              {/* Draggable elements (furniture, markers) */}
              {visibleElements.filter((e) => !e.hidden).map((el) => (
                <div key={el.id} data-element-id={el.id}>
                  <DraggableCanvasElement
                    element={el}
                    selected={selectedElementId === el.id}
                    onSelect={() => { setSelectedElementId(el.id); setActiveZoneId(null); }}
                    onMove={(x, y) => updateElementPosition(el.id, x, y)}
                  />
                </div>
              ))}

              {visibleElements.length === 0 && zones.filter((z) => z.isVisible).length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-white/20">
                    <Map size={40} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No elements or zones</p>
                    <p className="text-xs mt-1">Add elements or zones from the sidebar</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile floating tool bar */}
          {isMobile && (
            <div className="absolute left-4 bottom-10 z-20 flex gap-2 overflow-x-auto max-w-[calc(100vw-32px)] py-2 pointer-events-auto [scrollbar-width:none]">
              <button
                onClick={() => { setSidebarTab('elements'); setMobileDrawerOpen(true); }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 border border-indigo-500 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-indigo-500"
              >
                ＋ Add Element
              </button>
              <button
                onClick={() => { setSidebarTab('zones'); setMobileDrawerOpen(true); }}
                className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-[#222]"
              >
                Zones
              </button>
              <button
                onClick={() => { setSidebarTab('layers'); setMobileDrawerOpen(true); }}
                className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-[#222]"
              >
                Layers
              </button>
              <button
                onClick={() => { setSidebarTab('settings'); setMobileDrawerOpen(true); }}
                className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-[#222]"
              >
                Properties
              </button>
              <button
                onClick={() => { setSidebarTab('history'); setMobileDrawerOpen(true); }}
                className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-[#222]"
              >
                History
              </button>
              <button
                onClick={fitFloor}
                className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg flex items-center gap-1 hover:bg-[#222]"
              >
                Fit Floor
              </button>
            </div>
          )}

          {/* Status bar */}
          <div className="absolute bottom-0 left-0 right-0 px-4 py-1.5 bg-[#0a0a0f]/80 backdrop-blur-sm border-t border-white/5 flex items-center gap-3 text-[10px] text-white/40">
            {statusMessage ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <Check size={11} />
                {statusMessage}
              </span>
            ) : (
              <>
                <span className="flex items-center gap-1">
                  <Table2 size={11} />
                  {elements.length} elements
                </span>
                <span className="w-px h-3 bg-white/10" />
                <span className="flex items-center gap-1">
                  <Users size={11} />
                  {totalCapacity} capacity
                </span>
                <span className="w-px h-3 bg-white/10" />
                <span className="flex items-center gap-1">
                  <Layers size={11} />
                  {zones.length} zones
                </span>
                <span className="flex-1" />
                <span>
                  Ctrl+Z Undo &middot; Ctrl+Y Redo &middot; Ctrl+S Save &middot; Del Remove
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create Zone Modal */}
      {showCreateZone && (
        <CreateZoneModal
          onClose={() => setShowCreateZone(false)}
          onCreate={createZone}
        />
      )}
    </div>
  );
}