# NightOps Full Operations Pack

## What is included

31 production structured App Router pages covering Command, Calendar, Reservations, Floor & Tables, Staff, Promoters, Approvals, Incidents, Social Command and Reports.

Shared responsive operational screen with metrics, search, filters, table/list views and action controls.

A responsive sidebar matching the NightOps visual direction.

Repository interfaces with mock fallback and a Supabase adapter starter.

## Install

1. Extract the ZIP at the root of `NightOps-OS-SevenRooms-Killer`.
2. Allow folders to merge. Do not delete your existing files.
3. Ensure your TypeScript alias maps `@/*` to the project root.
4. Ensure `lucide-react` is installed.
5. Mount `NightOpsSidebar` inside the venue dashboard layout if your existing sidebar is being replaced.
6. Run:

```powershell
npm install
npm run build
```

## Important integration point

The supplied pages are immediately visible and interactive with deterministic sample records. Connect each page to existing repositories by replacing the config rows in `lib/nightops/data/module-config.ts` with server loaded data, or instantiate `SupabaseOperationsRepository` using your existing server Supabase client.

The adapter deliberately avoids bypassing RLS. Do not use a service role client in browser components.
