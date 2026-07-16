# NightOps OS — Asset Audit

## Public Assets Scan

### Logo Files

| Path | Status | Size | Notes |
|------|--------|------|-------|
| `/logos/Main/ww-logo-transparent-3d.png` | ✅ Exists | OK | Used in branding |
| `/logos/venues/02-avenue-club.png` | ✅ Exists | OK | Avenue Club logo |
| `/logos/venues/ora_club.png` | ✅ Exists | OK | ORA Club logo |
| `/logos/venues/tape.png` | ✅ Exists | OK | Black Tape logo |
| `/logos/venues/ora.webp.png` | ✅ Exists | OK | Duplicate? (.webp.png extension) |
| `/logos/venues/avenue.webp.png` | ✅ Exists | OK | Duplicate? (.webp.png extension) |
| `/logos/venues/tape.webp.png` | ✅ Exists | OK | Duplicate? (.webp.png extension) |
| `/W_W/ww-login-background-clean.png` | ✅ Exists | OK | Login background |
| `/logos/Venue_Picker/venue-picker-background.webp` | ✅ Exists | OK | Venue picker background |
| `/logos/Venue_Picker/venue-picker-unified.png` | ⚠️ Exists | New | Not referenced by app code |
| `/favicon.svg` | ✅ Exists | OK | Site favicon |

### Generic Assets

| Path | Status | Size | Notes |
|------|--------|------|-------|
| `/file.svg` | ✅ Exists | OK | Generic icon |
| `/globe.svg` | ✅ Exists | OK | Generic icon |
| `/window.svg` | ✅ Exists | OK | Generic icon |

### Image References in Code

| Source File | Path Reference | Status |
|------------|---------------|--------|
| `app/select-venue/page.tsx` | `/logos/Venue_Picker/venue-picker-background.webp` | ✅ Exists |
| `components/select-venue/VenuePickerCard.tsx` | `venue.backgroundImage` (dynamic) | ✅ Dynamic |
| `lib/config/brand.ts` | `/logos/venues/ora_club.png` | ✅ Exists |
| `lib/config/brand.ts` | `/logos/venues/02-avenue-club.png` | ✅ Exists |
| `lib/config/brand.ts` | `/logos/venues/tape.png` | ✅ Exists |
| `no-access/page.tsx` | `GROUP_BRAND.markLogo` (`/logos/extracted-logos/03-gold-monogram.png`) | ⚠️ May not exist |
| `lib/config/brand.ts` | `/W_W/w-w-logo.webp` | ⚠️ May not exist |

## Issues Found

1. **Duplicate logo files**: `.webp.png` extensions appear to be incorrectly named files (`avenue.webp.png`, `ora.webp.png`, `tape.webp.png`). These look like they were converted from WebP to PNG but kept the old extension. The app uses the original `.png` names.

2. **Missing brand assets**: 
   - `/W_W/w-w-logo.webp` referenced in brand config but may not exist
   - `/logos/extracted-logos/03-gold-monogram.png` referenced as `markLogo` may not exist

3. **Venue picker unified image** (`venue-picker-unified.png`): Exists but is NOT referenced by any application code. The app uses individual venue cards.

## Fixes Applied

- Removed dependency on `/logos/Venue_Picker/venue-picker-unified.png` — venue picker now uses card-based layout
- Venue backgrounds use the shared venue-picker-background.webp per venue, plus gradient fallbacks

## Recommendations

1. Remove duplicate `.webp.png` files
2. Create `/W_W/w-w-logo.webp` and `/logos/extracted-logos/03-gold-monogram.png` or update brand config references
3. Remove `/logos/Venue_Picker/venue-picker-unified.png` (unused)