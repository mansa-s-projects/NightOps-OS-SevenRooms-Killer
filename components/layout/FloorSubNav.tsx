import type { NavChild } from "./types";

export const floorNavChildren: NavChild[] = [
  {
    id: "floor-live",
    label: "Live Floor",
    href: "/v/[venueSlug]/floor/live",
    icon: "⬢",
  },
  {
    id: "floor-tables",
    label: "Table Inventory",
    href: "/v/[venueSlug]/floor/tables",
    icon: "▣",
  },
  {
    id: "floor-zones",
    label: "Zones & Sections",
    href: "/v/[venueSlug]/floor/zones",
    icon: "▦",
  },
  {
    id: "floor-editor",
    label: "Floor Plan Editor",
    href: "/v/[venueSlug]/floor/editor",
    icon: "✎",
  },
  {
    id: "floor-deployment",
    label: "Staff Deployment",
    href: "/v/[venueSlug]/floor/deployment",
    icon: "⊕",
  },
  {
    id: "floor-versions",
    label: "Plan Versions",
    href: "/v/[venueSlug]/floor/versions",
    icon: "⇄",
  },
  {
    id: "floor-heatmaps",
    label: "Revenue Heatmaps",
    href: "/v/[venueSlug]/floor/revenue-heatmaps",
    icon: "◈",
  },
  {
    id: "floor-settings",
    label: "Floor Settings",
    href: "/v/[venueSlug]/floor/settings",
    icon: "✦",
  },
];
