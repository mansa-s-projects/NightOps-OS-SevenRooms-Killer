# NightOps OS — Database Changes

## Current Schema Status

The existing database schema (migrations `001_nightops_core.sql`, `002_workforce_command.sql`, `003_wnw_access_control.sql`) already contains all required tables. No new migrations were created during this implementation cycle.

## Existing Tables (Used by the Application)

| Table | Purpose | Status |
|-------|---------|--------|
| `venues` | Venue definitions (ORA, Avenue, Black Tape) | ✅ Used |
| `profiles` | User profiles, platform owner flag | ✅ Used |
| `venue_metrics` | Live operational metrics | ✅ Used |
| `reservations` | Booking and reservation records | ✅ Used |
| `staff` | Staff members per venue | ✅ Used |
| `alerts` | Operational alerts and notifications | ✅ Used |
| `audit_logs` | Security and activity audit trail | ✅ Used |

### Access Control Tables (Migration 003)

| Table | Purpose | Status |
|-------|---------|--------|
| `venue_memberships` | User-to-venue role assignments | ✅ Used |
| `organization_memberships` | User-to-org role assignments | ✅ Used |
| `roles` | Available role definitions | ✅ Used |
| `permissions` | Permission definitions per role | ✅ Used |
| `organization_branding` | Organization-level branding | ✅ Referenced |
| `venue_branding` | Venue-level branding | ✅ Referenced |

### Workforce Tables (Migration 002)

| Table | Purpose | Status |
|-------|---------|--------|
| `staff_production` | Extended staff records (production) | ✅ Used |
| `attendance` | Staff clock-in/out records | ✅ Used |
| `shifts` | Scheduled shifts | ✅ Used |

### Application Tables

| Table | Purpose | Status |
|-------|---------|--------|
| `guests` | Guest profiles and CRM data | ✅ Used |
| `events` | Calendar events | ✅ Used |
| `promoters` | Promoter records | ✅ Used |
| `approvals` | Approval queue | ✅ Used |
| `incidents` | Incident reports | ✅ Used |
| `floor_plans` | Floor plan definitions | ✅ Used |
| `floor_tables` | Individual table definitions | ✅ Used |

## Repository Layer

All repositories use typed interfaces with Supabase implementations:

| Repository | Interface | Implementation |
|-----------|-----------|---------------|
| `GuestRepository` | Guest CRUD | Supabase |
| `EventsRepository` | Event CRUD | Supabase |
| `ReservationsRepository` | Reservation CRUD | Supabase |
| `PromotersRepository` | Promoter CRUD | Supabase |
| `ApprovalsRepository` | Approval lifecycle | Supabase |
| `IncidentsRepository` | Incident CRUD | Supabase |
| `StaffRepository` | Staff CRUD | Supabase |
| `ShiftsRepository` | Shift CRUD | Supabase |
| `AttendanceRepository` | Attendance CRUD | Supabase |
| `FloorRepository` | Floor plan CRUD | Supabase |
| `FloorTablesRepository` | Table CRUD | Supabase |
| `OperationsRepository` | Night operations | Supabase |

## RLS Policies

All access control uses Supabase Row-Level Security with:
- `is_venue_member(venue_id)` RPC function
- `is_organization_member(org_id)` RPC function
- `has_venue_permission(venue_id, permission_key)` RPC function
- `has_organization_permission(org_id, permission_key)` RPC function

RLS ensures:
- Users only see data for venues they belong to
- Platform owners bypass membership checks
- Role-based action restrictions
- Audit logging on all create/update/delete operations