NIGHTOPS CODED VENUE PICKER

This replacement removes the single flattened venue-picker image and renders the page as real React/Tailwind UI.

Files:
1. app/select-venue/page.tsx
2. components/select-venue/VenuePickerCard.tsx

Expected assets:
public/images/venues/ora.webp
public/images/venues/avenue.webp
public/images/venues/tape.webp
public/logos/venues/ora.png
public/logos/venues/avenue.png
public/logos/venues/tape.png

If your asset names differ, update only the six paths in app/select-venue/page.tsx.

The page no longer uses:
public/logos/Venue_Picker/venue-picker-unified.png

Required dependency:
npm install lucide-react