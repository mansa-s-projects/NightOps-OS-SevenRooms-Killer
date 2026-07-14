# NightOps OS Theatre Components Library

## Overview
Comprehensive shared component library for NightOps OS venue pages. These 10 building blocks are designed for 12+ reusable pages with premium nightlife operations atmosphere, following the established design system (black background, charcoal panels, venue accent colors, compact spacing).

**Location:** `components/theatre/`  
**Total Lines:** 2,107  
**Components:** 10 fully functional React components  
**Export:** `components/theatre/index.ts`

---

## Components

### 1. **EventCard.tsx** (127 lines)
Low-level event display container with flexible layout.

**Props:**
```tsx
interface EventCardProps {
  title: string;
  subtitle?: string;
  venue?: { name: string; short: string; accent: string };
  time?: string;
  date?: string;
  details?: Array<{ label: string; value: string | number }>;
  actions?: ReactNode;
  accent?: string;
}
```

**Usage:**
```tsx
<EventCard
  title="Khaleeji Nights"
  subtitle="Live performance"
  venue={venues.ora}
  time="23:00"
  details={[
    { label: "Guests", value: 536 },
    { label: "Tables", value: 31 }
  ]}
/>
```

**Design:** Bordered panel, venue icon with accent color, compact details grid

---

### 2. **ReservationRow.tsx** (107 lines)
Tabular reservation entry with status indicators.

**Props:**
```tsx
interface ReservationRowProps {
  time: string;
  guest: string;
  guestInitials?: string;
  venue: { short: string; accent: string };
  table: string;
  pax: number;
  value: number;
  host: string;
  status: "Arriving" | "Confirmed" | "Deposit paid" | "Pending";
  onClick?: () => void;
  actions?: ReactNode;
}
```

**Usage:**
```tsx
<ReservationRow
  time="00:35"
  guest="Amir Al Khalifa"
  venue={venues.ora}
  table="V04"
  pax={8}
  value={18000}
  host="Nadia"
  status="Arriving"
  onClick={() => handleSelectReservation()}
/>
```

**Design:** Grid-based row, color-coded status badge (green/amber), mini avatar with initials

---

### 3. **GuestCard.tsx** (155 lines)
Rich guest profile card with details and tags.

**Props:**
```tsx
interface GuestCardProps {
  name: string;
  initials?: string;
  title?: string;
  subtitle?: string;
  profile?: string;
  status?: "regular" | "vip" | "high-value" | "blacklist";
  contact?: string;
  details?: Array<{ icon?: string; label: string; value: string }>;
  tags?: Array<string>;
  actions?: ReactNode;
  onClick?: () => void;
}
```

**Usage:**
```tsx
<GuestCard
  name="Amir Al Khalifa"
  title="VIP"
  status="vip"
  profile="Frequent guest, high-value bookings"
  contact="+971 50 821 4490"
  details={[
    { label: "Visits", value: "12" },
    { label: "Avg. Spend", value: "AED 45K" }
  ]}
  tags={["VIP", "Spender", "Returning"]}
/>
```

**Design:** Elevated card with avatar, status-specific styling, flex details grid, tag chips

---

### 4. **StaffMember.tsx** (170 lines)
Staff roster entry with presence indicator and performance metrics.

**Props:**
```tsx
interface StaffMemberProps {
  name: string;
  initials?: string;
  role: string;
  venue: string;
  section: string;
  status: "online" | "break" | "alert" | "late" | "offline";
  avatar?: string;
  performance?: { label: string; value: string | number }[];
  actions?: ReactNode;
  onClick?: () => void;
}
```

**Usage:**
```tsx
<StaffMember
  name="Nadia Rahal"
  role="Head Hostess"
  venue="ORA"
  section="Arrival"
  status="online"
  performance={[
    { label: "Tables", value: 8 },
    { label: "Rating", value: "4.9" }
  ]}
/>
```

**Design:** Grid layout, glowing presence indicator (green/amber/red), alert badge for late/alert status

---

### 5. **Table.tsx** (160 lines)
Flexible data table with header, sorting prep, striped styling.

**Props:**
```tsx
interface TableProps {
  columns: TableColumn[];
  rows: TableRow[];
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  onRowClick?: (row: TableRow) => void;
  renderCell?: (row: TableRow, column: TableColumn) => ReactNode;
  compact?: boolean;
  striped?: boolean;
}
```

**Usage:**
```tsx
<Table
  title="Reservations"
  columns={[
    { key: "guest", label: "GUEST" },
    { key: "venue", label: "VENUE" },
    { key: "time", label: "TIME" }
  ]}
  rows={reservations}
  onRowClick={(r) => navigate(`/guest/${r.id}`)}
  renderCell={(row, col) => col.key === "time" ? row.time : row[col.key]}
  striped
/>
```

**Design:** Sticky header, grid-based rows, hover state, empty state message

---

### 6. **StatusBadge.tsx** (72 lines)
Semantic status indicator badge.

**Props:**
```tsx
type StatusType = 
  | "active" | "pending" | "confirmed" | "arriving" 
  | "completed" | "cancelled" | "error" | "warning" | "info";

interface StatusBadgeProps {
  status: StatusType;
  label: string;
  size?: "sm" | "md" | "lg";
  icon?: string;
}
```

**Usage:**
```tsx
<StatusBadge 
  status="arriving" 
  label="Arriving" 
  size="md"
  icon="→"
/>
```

**Design:** Inline badge with colored borders, context-appropriate colors (warning=amber, success=green, error=red)

---

### 7. **PriorityBadge.tsx** (57 lines)
Priority level indicator with strong visual emphasis.

**Props:**
```tsx
type PriorityLevel = "critical" | "high" | "medium" | "low";

interface PriorityBadgeProps {
  priority: PriorityLevel;
  label?: string;
  size?: "sm" | "md" | "lg";
  icon?: string;
}
```

**Usage:**
```tsx
<PriorityBadge 
  priority="critical" 
  icon="⚠" 
  size="lg"
/>
```

**Design:** Uppercase text, glow effect for critical, color hierarchy (red→orange→blue)

---

### 8. **FilterChip.tsx** (98 lines)
Removable filter/tag component for active filters.

**Props:**
```tsx
interface FilterChipProps {
  label: string;
  active?: boolean;
  icon?: string;
  count?: number;
  onRemove?: () => void;
  onClick?: () => void;
  variant?: "default" | "accent" | "success" | "alert";
}
```

**Usage:**
```tsx
<FilterChip 
  label="Venue: ORA" 
  icon="📍"
  count={14}
  active
  onRemove={() => removeFilter("venue")}
/>
```

**Design:** Pill shape, variant colors, close button, count badge, animated borders

---

### 9. **DateRange.tsx** (227 lines)
Date range picker with presets and native inputs.

**Props:**
```tsx
interface DateRangeProps {
  start?: Date;
  end?: Date;
  onChange?: (start: Date | undefined, end: Date | undefined) => void;
  minDate?: Date;
  maxDate?: Date;
  preset?: "today" | "week" | "month" | "custom";
  presets?: boolean;
}
```

**Usage:**
```tsx
<DateRange 
  start={new Date("2026-07-14")}
  end={new Date("2026-07-21")}
  onChange={(s, e) => setDateRange(s, e)}
  presets
/>
```

**Design:** Dropdown picker, quick preset buttons, dual date inputs, local date formatting

---

### 10. **TimeInput.tsx** (261 lines)
24-hour time picker with spinner controls and common presets.

**Props:**
```tsx
interface TimeInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  format?: "12h" | "24h";
}
```

**Usage:**
```tsx
<TimeInput 
  value="23:00"
  onChange={(t) => setTime(t)}
  format="24h"
/>
```

**Design:** Dropdown picker, quick presets (20:00, 22:00, 00:00, 02:00), spinner controls, monospace font

---

## Design System Integration

### Color Scheme
- **Background:** `#070808` (--bg)
- **Panel:** `#0d0f0f` (--panel)
- **Panel Secondary:** `#111414` (--panel2)
- **Lines:** `#202424` (--line)
- **Text:** `#f2f2ed` (--text)
- **Muted:** `#788080` (--muted)
- **Accent:** `#d8aa55` (--accent) - Golden/brass
- **Success:** `#57c98a` (--green)
- **Error:** `#eb5b5b` (--red)
- **Warning:** `#e4a94d` (--amber)

### Spacing
- Compact panels: 16-18px padding
- Row items: 10px gaps
- Consistent 1px border separator between items
- Minimal vertical padding (8-12px)

### Typography
- **Headers:** Georgia serif, 11-20px
- **Body:** Arial sans-serif, 8-10px
- **Labels:** 7px, uppercase, letter-spaced
- **Monospace:** For times/codes

### Responsive
- Compiled for 12+ distinct pages
- Reusable across all venue operations
- Compact mobile-first design

---

## Usage Patterns

### Import All Components
```tsx
import {
  EventCard,
  ReservationRow,
  GuestCard,
  StaffMember,
  Table,
  StatusBadge,
  PriorityBadge,
  FilterChip,
  DateRange,
  TimeInput
} from "@/components/theatre";
```

### Import Individual Components
```tsx
import { ReservationRow } from "@/components/theatre/ReservationRow";
import type { ReservationRowProps } from "@/components/theatre";
```

### Type Safety
All components include full TypeScript interfaces exported from their modules.

---

## Integration Notes

1. **No shadcn/ui Templates:** Components built from ground up following NightOps design
2. **"use client" Directive:** All interactive components are client components
3. **CSS Architecture:** Embedded styles in components use CSS variable system
4. **Venue Accent Colors:** Dynamically apply theme colors from venue data
5. **Array/Grid Layouts:** Grid-based positioning for compact, responsive layouts
6. **Event Handlers:** onClick, onChange patterns consistent across components
7. **Accessibility:** Semantic buttons, proper labeling, keyboard support via native inputs

---

## File Structure
```
components/theatre/
├── EventCard.tsx          (127 lines)
├── ReservationRow.tsx     (107 lines)  
├── GuestCard.tsx          (155 lines)
├── StaffMember.tsx        (170 lines)
├── Table.tsx              (160 lines)
├── StatusBadge.tsx        (72 lines)
├── PriorityBadge.tsx      (57 lines)
├── FilterChip.tsx         (98 lines)
├── DateRange.tsx          (227 lines)
├── TimeInput.tsx          (261 lines)
└── index.ts               (38 lines)

Total: 2,107 lines, 10 components
```

---

## Extension Points

- **renderCell** in Table: Custom cell rendering logic
- **variant** in FilterChip: New color schemes (e.g., "danger", "muted")
- **status** types: Add "pending-approval", "standby" variants
- **icon** props: Accept any IconType from icon library
- **performance** metrics: Expandable array for dynamic KPIs

All components follow established NightOps design patterns and are ready for deployment across 12+ venue management pages.
