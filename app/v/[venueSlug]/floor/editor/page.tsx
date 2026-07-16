'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Save,
  Upload,
  Undo2,
  Redo2,
  Eye,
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
} from 'lucide-react';

type VenueSection = 'main' | 'vip' | 'stage' | 'bar' | 'entrance' | 'outdoor';
type FurnitureType = 'table' | 'booth' | 'barstool' | 'partition';
type FloorElementType = 'table' | 'booth' | 'stage' | 'bar' | 'entrance_marker' | 'vip_area' | 'partition';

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
  notes?: string;
}

interface Zone {
  id: string;
  name: string;
  section: VenueSection;
  color: string;
  capacity: number;
  elements: string[];
}

interface VersionEntry {
  id: string;
  label: string;
  timestamp: string;
  author: string;
  published: boolean;
}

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

const FURNITURE_PRESETS: Record<FurnitureType, { width: number; height: number; color: string; label: string }> = {
  table: { width: 80, height: 80, color: '#6366f1', label: 'Table' },
  booth: { width: 120, height: 90, color: '#8b5cf6', label: 'Booth' },
  barstool: { width: 40, height: 40, color: '#f59e0b', label: 'Bar Stool' },
  partition: { width: 160, height: 12, color: '#64748b', label: 'Partition' },
};

const MOCK_VERSIONS: VersionEntry[] = [
  { id: 'v1', label: 'Initial layout', timestamp: '2026-07-10T09:00:00Z', author: 'admin', published: false },
  { id: 'v2', label: 'Added VIP section', timestamp: '2026-07-12T14:30:00Z', author: 'admin', published: false },
  { id: 'v3', label: 'Bar repositioned', timestamp: '2026-07-14T11:15:00Z', author: 'manager', published: true },
];

function generateId(): string {
  return `el-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ──────── Zone Manager Sub-Panel ──────── */
function ZoneManager({
  zones,
  activeZone,
  onSelectZone,
  onCreateZone,
  onDeleteZone,
}: {
  zones: Zone[];
  activeZone: string | null;
  onSelectZone: (id: string | null) => void;
  onCreateZone: () => void;
  onDeleteZone: (id: string) => void;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
          <Layers size={13} />
          Zones
        </h4>
        <button
          onClick={onCreateZone}
          className="p-1 rounded hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          title="Create zone"
        >
          <Plus size={14} />
        </button>
      </div>
      <div className="space-y-1 max-h-40 overflow-y-auto">
        {zones.map((z) => (
          <button
            key={z.id}
            onClick={() => onSelectZone(activeZone === z.id ? null : z.id)}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-left transition-colors ${
              activeZone === z.id ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/5'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: z.color }}
            />
            <span className="truncate flex-1">{z.name}</span>
            <span className="text-white/40">{z.elements.length}</span>
            {activeZone === z.id && (
              <button
                onClick={(e) => { e.stopPropagation(); onDeleteZone(z.id); }}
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

/* ──────── Canvas Drag Handle ──────── */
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

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={(_, info) => onMove(element.x + info.offset.x, element.y + info.offset.y)}
      onClick={onSelect}
      initial={{ x: element.x, y: element.y }}
      animate={{ x: element.x, y: element.y }}
      style={{
        width: element.width,
        height: element.height,
        rotate: element.rotation,
      }}
      className={`absolute flex flex-col items-center justify-center rounded-lg cursor-grab active:cursor-grabbing border-2 transition-shadow ${
        selected
          ? 'border-white shadow-[0_0_0_2px_rgba(255,255,255,0.3)] z-20'
          : 'border-transparent hover:border-white/30 z-10'
      }`}
    >
      <div
        className="absolute inset-0 rounded-lg opacity-80"
        style={{ backgroundColor: element.color }}
      />
      <div className="relative flex flex-col items-center gap-0.5 text-white">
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
  const venueSlug = (params?.venueSlug as string) || "ora";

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
    { id: 'zone-main', name: 'Main Dance Floor', section: 'main', color: SECTION_COLORS.main, capacity: 120, elements: [] },
    { id: 'zone-vip', name: 'VIP Section', section: 'vip', color: SECTION_COLORS.vip, capacity: 40, elements: [] },
    { id: 'zone-stage', name: 'Performance Area', section: 'stage', color: SECTION_COLORS.stage, capacity: 0, elements: [] },
  ]);
  const [versions] = useState<VersionEntry[]>(MOCK_VERSIONS);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<VenueSection | 'all'>('all');
  const [sidebarTab, setSidebarTab] = useState<'elements' | 'zones' | 'settings' | 'history'>('elements');
  const [canvasScale, setCanvasScale] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  /* ── Computed ── */
  const visibleElements = useMemo(
    () => (activeSection === 'all' ? elements : elements.filter((e) => e.section === activeSection)),
    [elements, activeSection],
  );

  const selectedElement = useMemo(
    () => elements.find((e) => e.id === selectedElementId) ?? null,
    [elements, selectedElementId],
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

  /* ── Status bar helper ── */
  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  }, []);

  /* ── Element CRUD ── */
  const addElement = useCallback(
    (type: FloorElementType, section: VenueSection) => {
      const preset = FURNITURE_PRESETS[type as FurnitureType] ?? { width: 70, height: 70, color: SECTION_COLORS[section], label: type.replace(/_/g, ' ') };
      const newEl: FloorElement = {
        id: generateId(),
        type,
        section,
        label: `${preset.label} ${elements.length + 1}`,
        x: 60 + (elements.length % 6) * 90,
        y: 280 + Math.floor(elements.length / 6) * 90,
        width: preset.width,
        height: preset.height,
        rotation: 0,
        capacity: 4,
        color: preset.color,
        locked: false,
      };
      setElements((prev) => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      showStatus(`Added ${newEl.label}`);
    },
    [elements, showStatus],
  );

  const deleteElement = useCallback(
    (id: string) => {
      setElements((prev) => prev.filter((e) => e.id !== id));
      if (selectedElementId === id) setSelectedElementId(null);
      showStatus('Element removed');
    },
    [selectedElementId, showStatus],
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const src = elements.find((e) => e.id === id);
      if (!src) return;
      const clone: FloorElement = { ...src, id: generateId(), label: `${src.label} (copy)`, x: src.x + 20, y: src.y + 20, locked: false };
      setElements((prev) => [...prev, clone]);
      setSelectedElementId(clone.id);
      showStatus(`Duplicated ${src.label}`);
    },
    [elements, showStatus],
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

  /* ── Zone CRUD ── */
  const createZone = useCallback(() => {
    const newZone: Zone = {
      id: `zone-${Date.now()}`,
      name: `Zone ${zones.length + 1}`,
      section: 'main',
      color: '#6b7280',
      capacity: 50,
      elements: [],
    };
    setZones((prev) => [...prev, newZone]);
    setActiveZoneId(newZone.id);
    showStatus('Zone created');
  }, [zones, showStatus]);

  const deleteZone = useCallback(
    (id: string) => {
      setZones((prev) => prev.filter((z) => z.id !== id));
      if (activeZoneId === id) setActiveZoneId(null);
      showStatus('Zone deleted');
    },
    [activeZoneId, showStatus],
  );

  /* ── Save / Load / Publish ── */
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveMessage(null);
    await new Promise((r) => setTimeout(r, 800));
    const snapshot = { elements, zones, savedAt: new Date().toISOString(), totalCapacity };
    try {
      localStorage.setItem('floor-editor-latest', JSON.stringify(snapshot));
      setSaveMessage('Saved locally');
    } catch {
      setSaveMessage('Save failed');
    }
    setIsSaving(false);
    setTimeout(() => setSaveMessage(null), 2500);
    showStatus('Floor plan saved');
  }, [elements, zones, totalCapacity, showStatus]);

  const handleLoad = useCallback(() => {
    try {
      const raw = localStorage.getItem('floor-editor-latest');
      if (!raw) { showStatus('No saved layout found'); return; }
      const data = JSON.parse(raw);
      if (data.elements) setElements(data.elements);
      if (data.zones) setZones(data.zones);
      showStatus('Layout restored from local storage');
    } catch {
      showStatus('Failed to load saved layout');
    }
  }, [showStatus]);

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
    (versionId?: string) => {
      showStatus(`Published version ${versionId ?? 'current'} — live floor updated`);
    },
    [showStatus],
  );

  const handleRestoreVersion = useCallback(
    (versionId: string) => {
      const v = versions.find((x) => x.id === versionId);
      showStatus(`Restored "${v?.label ?? versionId}" (mock — real data load from DB)`);
    },
    [versions, showStatus],
  );

  /* ── Clickaway handler ── */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-element-id]')) setSelectedElementId(null);
    };
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, []);

  /* ── Keyboard shortcuts ── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedElementId) {
        deleteElement(selectedElementId);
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
  }, [selectedElementId, deleteElement, duplicateElement, handleSave]);

  /* ──────── Render ──────── */
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a0a0f] text-white select-none">
      {/* ── Sidebar ── */}
      <aside className="w-[260px] shrink-0 bg-[#0f0f18] border-r border-white/5 flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Pen size={13} className="text-white" />
          </div>
          <span className="font-semibold text-sm">Floor Editor</span>
        </div>

        <div className="flex border-b border-white/5">
          {[
            { key: 'elements', icon: Grid3X3, label: 'Elements' },
            { key: 'zones', icon: Layers, label: 'Zones' },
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
                    {selectedElement.label}
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between"><span className="text-white/50">Type</span><span className="capitalize">{selectedElement.type.replace(/_/g, ' ')}</span></div>
                    <div className="flex justify-between"><span className="text-white/50">Section</span><span>{SECTION_LABELS[selectedElement.section]}</span></div>
                    <div className="flex justify-between"><span className="text-white/50">Capacity</span><span>{selectedElement.capacity} pax</span></div>
                    <div className="flex justify-between"><span className="text-white/50">Position</span><span>({Math.round(selectedElement.x)}, {Math.round(selectedElement.y)})</span></div>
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
                    <div className="flex gap-2 pt-2">
                      <button onClick={() => duplicateElement(selectedElement.id)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs"><Copy size={11} /> Copy</button>
                      <button onClick={() => deleteElement(selectedElement.id)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs"><Trash2 size={11} /> Delete</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {sidebarTab === 'zones' && (
            <ZoneManager zones={zones} activeZone={activeZoneId} onSelectZone={setActiveZoneId} onCreateZone={createZone} onDeleteZone={deleteZone} />
          )}

          {sidebarTab === 'settings' && (
            <div className="space-y-3">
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
              style={{ width: 800, height: 500, minWidth: '100%', minHeight: '100%' }}
            >
              {/* Section overlays */}
              {(['stage', 'vip', 'bar', 'entrance'] as VenueSection[]).map((sec) => (
                <div
                  key={sec}
                  className="absolute rounded-lg border border-dashed pointer-events-none"
                  style={{
                    borderColor: `${SECTION_COLORS[sec]}40`,
                    backgroundColor: `${SECTION_COLORS[sec]}08`,
                    ...(sec === 'stage' ? { top: 30, left: 200, width: 300, height: 130 } : {}),
                    ...(sec === 'vip' ? { top: 30, left: 400, width: 220, height: 220 } : {}),
                    ...(sec === 'bar' ? { top: 130, left: 30, width: 200, height: 90 } : {}),
                    ...(sec === 'entrance' ? { top: 280, left: 10, width: 110, height: 60 } : {}),
                  }}
                >
                  <span
                    className="absolute top-1 left-2 text-[9px] font-medium uppercase tracking-wider"
                    style={{ color: `${SECTION_COLORS[sec]}80` }}
                  >
                    {SECTION_LABELS[sec]}
                  </span>
                </div>
              ))}

              {/* Draggable elements */}
              {visibleElements.map((el) => (
                <div key={el.id} data-element-id={el.id}>
                  <DraggableCanvasElement
                    element={el}
                    selected={selectedElementId === el.id}
                    onSelect={() => setSelectedElementId(el.id)}
                    onMove={(x, y) => updateElementPosition(el.id, x, y)}
                  />
                </div>
              ))}

              {visibleElements.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-white/20">
                    <Map size={40} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No elements in this section</p>
                    <p className="text-xs mt-1">Add elements from the sidebar</p>
                  </div>
                </div>
              )}
            </div>
          </div>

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
                  Ctrl+S Save &middot; Ctrl+D Duplicate &middot; Del Remove
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}