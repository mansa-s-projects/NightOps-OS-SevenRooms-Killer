# NightOps OS — Remaining Items

## High Priority

1. **Create missing brand assets**
   - `/W_W/w-w-logo.webp` — referenced in brand config but may not exist
   - `/logos/extracted-logos/03-gold-monogram.png` — referenced as `markLogo` but may not exist

2. **Clean up duplicate asset files**
   - `avenue.webp.png`, `ora.webp.png`, `tape.webp.png` — these have confusing `.webp.png` extensions
   - `venue-picker-unified.png` — unused since venue picker uses card-based layout now

## Medium Priority

3. **ModuleScreen pages need per-module real data**
   - 18 pages use the generic ModuleScreen with demo data
   - Each should be replaced with a dedicated implementation using the proper Supabase repository
   - Priority modules: Floor Editor, Social Command, Reports, Staff Departments

4. **Command dashboard live data**
   - Current metrics use random demo values
   - Should connect to `venue_metrics` table for real-time data
   - Night session strip should use actual RPC queries

5. **Notification drawer**
   - Alert drawer currently has hardcoded items
   - Should connect to the `alerts` table with real-time subscriptions

6. **Quick actions panel**
   - Hardcoded action buttons
   - Should be configurable per-venue from the database

## Lower Priority

7. **Floor editor interactive features**
   - Current implementation uses generic ModuleScreen
   - Dragging, resizing, rotation, undo/redo require react-moveable or similar
   - Canvas-based rendering would be ideal for the floor plan editor

8. **Staff training module**
   - Should include training path tracking, assessments, certificates
   - Currently generic ModuleScreen

9. **Social command module**
   - Should connect to social media APIs
   - Campaign management, publishing, analytics
   - Currently generic ModuleScreen

10. **Real-time updates**
    - Supabase subscriptions for live floor, reservations, alerts
    - WebSocket-like behavior for staff deployment changes

11. **CSV export**
    - ModuleScreen has Export button but no actual export logic
    - Need CSV generation for all data tables

12. **Bulk selection and actions**
    - Many data tables lack multi-select
    - Bulk operations (assign, delete, export) needed

## Technical Debt

13. **Duplicate page wrapper pattern**
    - Some pages import `CommandSidebar` + `CommandHeader` directly
    - Others use `ModulePage` wrapper
    - Should standardize to one pattern

14. **TypeScript strictness improvements**
    - Some `(supabase as any)` casts in page components
    - `any` types used for form data and row objects
    - Migration to proper Database types needed

15. **Vinext/Wrangler configuration**
    - Project uses vinext + wrangler for Cloudflare deployment
    - Some scripts reference bash (CI, artifact validation)
    - Need Windows-native equivalents

16. **Test coverage**
    - No unit tests for page components
    - No integration tests for repository layer
    - Existing tests only check rendered HTML

## Build & CI

17. **Lint configuration**
    - ESLint configuration needs review — many pages skip linting
    - Run `npm run lint:win` to verify

18. **Windows build workflow**
    - `npm run lint` and `npm run install:ci` reference bash scripts
    - Added `lint:win` and `typecheck:win` variants
    - Full Windows CI pipeline needed