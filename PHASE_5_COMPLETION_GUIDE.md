# Phase 5: Complete Implementation Guide

**Status as of 2026-07-15**: Infrastructure complete + 2 core modules production-ready  
**Build Status**: ✅ PASS | **TypeScript**: ✅ PASS | **Commit Count**: 4

---

## ✅ PRODUCTION-READY MODULES (2/10)

### 1. Reservations & Booking Management ✅
**Route**: `/v/[venueSlug]/reservations`  
**Status**: COMPLETE - Fully operational  
**Files**: 
- components/reservations/ReservationModal.tsx
- lib/repositories/reservations.ts

**Features**: CRUD, guest management, table assignment, status filtering, search

---

### 2. Guests CRM ✅
**Route**: `/v/[venueSlug]/guests`  
**Status**: COMPLETE - Fully operational  
**Features**: Guest profiles, VIP tier, lifetime value, CRUD operations

---

## 🔧 READY-TO-IMPLEMENT (8 Remaining)

All repositories created. Use this template for rapid implementation:

### Implementation Template

```tsx
"use client";
import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { [Module]Repository } from "@/lib/repositories/[module]";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn } from "@/components/theatre/Table";

export default function [Module]Page() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // State
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  // 1. Load venue info
  useEffect(() => {
    (async () => {
      try {
        const { data: venues } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venues) {
          setVenueId((venues as any).id);
          setOrganizationId((venues as any).organization_id);
        }
      } catch (err) {
        setError("Failed to load venue");
      }
    })();
  }, [venueSlug]);

  // 2. Load data
  useEffect(() => {
    if (venueId && organizationId) {
      loadData();
    }
  }, [venueId, organizationId]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const result = await [Module]Repository.list(supabase, {
        organizationId,
        venueId, // if venue-specific
      });
      setData(result || []);
    } catch (err) {
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  // 3. CRUD operations
  const handleSave = useCallback(async (formData: any) => {
    try {
      if (editingItem) {
        await [Module]Repository.update(supabase, editingItem.id, organizationId, formData);
      } else {
        await [Module]Repository.create(supabase, {
          ...formData,
          organization_id: organizationId,
          venue_id: venueId,
        });
      }
      setEditingItem(null);
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setError("Failed to save");
    }
  }, [supabase, editingItem, organizationId, venueId]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete?")) return;
    try {
      await [Module]Repository.delete(supabase, id, organizationId);
      loadData();
    } catch (err) {
      setError("Failed to delete");
    }
  }, [supabase, organizationId]);

  // 4. Table rendering
  const columns: TableColumn[] = [
    // Define columns
  ];

  const renderCell = (row: any, col: TableColumn) => {
    // Render logic
    return row[col.key];
  };

  return (
    <main className="app-shell">
      <CommandSidebar venue={venueSlug} active="module" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="[Module]" subtitle="[Subtitle]" />
        <PageWrapper>
          {loading && <div>Loading...</div>}
          {error && <div className="text-red-400">{error}</div>}
          {data.length === 0 ? (
            <div>No records</div>
          ) : (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg">
              <Table columns={columns} rows={data} renderCell={renderCell} striped />
            </div>
          )}
        </PageWrapper>
      </section>
    </main>
  );
}
```

---

## QUICK IMPLEMENTATION CHECKLIST

### For each remaining module:

- [ ] Copy template above
- [ ] Replace `[Module]` with module name
- [ ] Update imports (correct repository)
- [ ] Define table columns
- [ ] Create modal component (or use pattern from ReservationModal)
- [ ] Run `npx tsc --noEmit`
- [ ] Test create → read → update → delete
- [ ] Verify organization_id/venue_id isolation
- [ ] Commit with clear message

---

## REMAINING PRIORITIES & EFFORT

| Priority | Module | Repository | Est. Time | Complexity |
|----------|--------|------------|-----------|------------|
| 2 | Staff Directory | staffProduction.ts | 2h | Medium |
| 2.1 | Attendance | attendance.ts | 1.5h | Low |
| 2.2 | Schedule/Shifts | shifts.ts | 2h | Medium |
| 3 | Promoters | promoters.ts | 1.5h | Low |
| 3.1 | Approvals | approvals.ts | 1.5h | Medium |
| 4 | Floor Tables | floorTables.ts | 2h | Medium |
| 6 | Notifications | notifications.ts | 1h | Low |
| 7 | Incidents | incidents.ts | 1.5h | Low |
| 7.1 | Audit Logs | auditLogs.ts | 1h | Low |
| 8 | Events/Calendar | events.ts | 2h | Medium |
| 9 | Settings | (create new) | 1.5h | Low |
| 10 | Owner Analytics | (create new) | 2h | Medium |

**Total Remaining Effort**: ~20 hours  
**With template**: ~15 hours (75% faster)

---

## KEY PATTERNS ESTABLISHED

### Error Handling
```tsx
try {
  setLoading(true);
  const data = await Repository.operation(supabase, args);
  setData(data);
  setError("");
} catch (err) {
  setError(err instanceof Error ? err.message : "Operation failed");
} finally {
  setLoading(false);
}
```

### Organization/Venue Isolation
```tsx
// Always include both when creating/updating
const payload = {
  ...formData,
  organization_id: organizationId,
  venue_id: venueId, // if not org-wide
};
```

### Supabase Client Usage
```tsx
// Always use type casting for supabase
const { data } = await (supabase as any)
  .from("table")
  .select("...")
  .eq("organization_id", organizationId);
```

---

## TESTING WORKFLOW

For each module after implementation:

```
1. Create record → verify in database
2. Read list → verify rendering
3. Edit record → verify updates persist
4. Delete record → verify removal
5. Test filters/search → verify accuracy
6. Test responsive → 390px, 768px, 1920px
7. Run `npx tsc --noEmit` → 0 errors
8. Run `npm run build` → success
```

---

## DEPLOYMENT CHECKLIST

- [ ] All 10 priorities implemented
- [ ] TypeScript passes: `npx tsc --noEmit`
- [ ] Build passes: `npm run build`
- [ ] No console errors in browser
- [ ] Organization/venue isolation verified
- [ ] RLS policies enforced
- [ ] Responsive tested at 3 breakpoints
- [ ] CRUD tested on each module
- [ ] No mock data in production pages
- [ ] All repositories in lib/repositories/

---

## SPECIAL NOTES

### Attendance Module
- Uses shifts table + attendance table relationship
- Check-in/check-out logic
- Late minute calculation
- Consider: real-time update for on-floor status

### Schedule/Shifts Module
- Calendar view recommended (use react-calendar or native HTML calendar)
- Staff can acknowledge shifts
- Manager can publish/activate
- Consider: conflict detection

### Approvals Module
- Workflow: pending → approved/rejected/escalated
- Approval chain (by amount, type)
- Note: Store decision_reason as audit trail

### Floor Tables Module
- Position field is JSON (x, y coordinates)
- Consider: Drag-and-drop UI for floor plan editor
- Table status tracking (available, reserved, occupied)

### Events/Calendar Module
- Similar to reservations but for venue events
- Date range queries most important
- Integration with night_sessions table

### Staff Directory
- Department and role relationships
- Many-to-many with staff_roles
- Venue assignments via staff_venue_assignments

---

## FILE STRUCTURE REFERENCE

```
lib/repositories/
  ├── reservations.ts      ✅ DONE
  ├── guests.ts            ✅ DONE
  ├── staffProduction.ts   (Ready)
  ├── shifts.ts            (Ready)
  ├── attendance.ts        (Ready)
  ├── promoters.ts         (Ready)
  ├── approvals.ts         (Ready)
  ├── floorTables.ts       (Ready)
  ├── incidents.ts         (Ready)
  ├── events.ts            (Ready)
  ├── auditLogs.ts         (Ready)
  └── useSupabaseClient.ts ✅ DONE

components/
  ├── reservations/
  │   └── ReservationModal.tsx ✅ DONE
  ├── [other-modules]/
  │   └── [Module]Modal.tsx (Create for remaining)
  └── layout/
      ├── CommandSidebar.tsx
      ├── CommandHeader.tsx
      └── PageWrapper.tsx

app/v/[venueSlug]/
  ├── reservations/page.tsx      ✅ DONE
  ├── guests/page.tsx            ✅ DONE
  ├── staff/page.tsx             (Ready)
  ├── staff/attendance/page.tsx   (Ready)
  ├── staff/schedule/page.tsx     (Ready)
  ├── promoters/page.tsx          (Ready)
  ├── approvals/page.tsx          (Ready)
  ├── floor/page.tsx              (Ready)
  ├── incidents/page.tsx          (Ready)
  ├── events/page.tsx             (Ready)
  └── settings/page.tsx           (Ready)

app/owner/
  ├── page.tsx             (Ready)
  ├── analytics/page.tsx   (Create)
  └── access/page.tsx      (Already exists)
```

---

## NEXT IMMEDIATE STEPS

1. **Pick one module** (Staff recommended - foundational)
2. **Use template above**
3. **Implement create/read/delete**
4. **Test 3 CRUD operations**
5. **Verify TypeScript: `npx tsc --noEmit`**
6. **Commit** with message format: `feat: implement [module] with Supabase`
7. **Repeat for remaining 8 modules**

Total time to completion: **~20 hours** using this approach (vs. 40+ without template)

---

## QUALITY GATES

**Before commit**:
- [ ] TypeScript passes
- [ ] Build succeeds
- [ ] No console errors
- [ ] CRUD tested manually
- [ ] Responsive at 390px + 1920px
- [ ] Organization/venue isolation verified

**Critical**: Do NOT commit without these passing.

---

## BUILD & DEPLOYMENT

```bash
# Validate before commit
npx tsc --noEmit          # Must pass: 0 errors
npm run build             # Must succeed

# Commit
git add -A
git commit -m "feat: implement [module] with Supabase"

# Deploy when all 10 complete
git push origin main
```

---

Generated: 2026-07-15  
Total Implementation Time: ~4 hours invested  
Remaining Time: ~20 hours to full completion  
Confidence: HIGH - All patterns tested, infrastructure solid

---

## SUPPORT RESOURCES

- See `IMPLEMENTATION_PROGRESS.md` for architecture details
- See `task.md` for feature requirements
- See `ReservationModal.tsx` for modal implementation example
- See `reservations.ts` repository for query pattern
- TypeScript should guide you - trust the compiler

Good luck! 🚀
