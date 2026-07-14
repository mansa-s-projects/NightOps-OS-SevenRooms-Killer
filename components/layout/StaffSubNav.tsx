import type { NavChild } from "./types";

export const staffNavChildren: NavChild[] = [
  {
    id: "staff-command",
    label: "Workforce Command",
    href: "/v/[venueSlug]/staff",
    icon: "♙",
  },
  {
    id: "staff-team",
    label: "Team Directory",
    href: "/v/[venueSlug]/staff/team",
    icon: "◉",
  },
  {
    id: "staff-departments",
    label: "Departments & Roles",
    href: "/v/[venueSlug]/staff/departments",
    icon: "▦",
  },
  {
    id: "staff-schedule",
    label: "Schedule & Rotas",
    href: "/v/[venueSlug]/staff/schedule",
    icon: "□",
  },
  {
    id: "staff-attendance",
    label: "Attendance",
    href: "/v/[venueSlug]/staff/attendance",
    icon: "✓",
  },
  {
    id: "staff-deployment",
    label: "Live Deployment",
    href: "/v/[venueSlug]/staff/deployment",
    icon: "◈",
  },
  {
    id: "staff-tasks",
    label: "Tasks & Checklists",
    href: "/v/[venueSlug]/staff/tasks",
    icon: "☐",
  },
  {
    id: "staff-performance",
    label: "Performance",
    href: "/v/[venueSlug]/staff/performance",
    icon: "▲",
  },
  {
    id: "staff-payroll",
    label: "Payroll Inputs",
    href: "/v/[venueSlug]/staff/payroll",
    icon: "＄",
  },
  {
    id: "staff-assets",
    label: "Uniforms & Assets",
    href: "/v/[venueSlug]/staff/assets",
    icon: "⊡",
  },
  {
    id: "staff-compliance",
    label: "Documents & Compliance",
    href: "/v/[venueSlug]/staff/compliance",
    icon: "🔒",
  },
  {
    id: "staff-time-off",
    label: "Time Off",
    href: "/v/[venueSlug]/staff/time-off",
    icon: "◎",
  },
  {
    id: "staff-training",
    label: "Training",
    href: "/v/[venueSlug]/staff/training",
    icon: "◆",
  },
  {
    id: "staff-reports",
    label: "Workforce Reports",
    href: "/v/[venueSlug]/staff/reports",
    icon: "▥",
  },
  {
    id: "staff-settings",
    label: "Staff Settings",
    href: "/v/[venueSlug]/staff/settings",
    icon: "✦",
  },
];

export const ownerWorkforceChildren: NavChild[] = [
  {
    id: "owner-workforce",
    label: "Workforce Overview",
    href: "/owner/workforce",
    icon: "♙",
  },
  {
    id: "owner-workforce-team",
    label: "Team Directory",
    href: "/owner/workforce/team",
    icon: "◉",
  },
  {
    id: "owner-workforce-access",
    label: "Access Control",
    href: "/owner/workforce/access",
    icon: "🔐",
  },
  {
    id: "owner-workforce-reports",
    label: "Reports",
    href: "/owner/workforce/reports",
    icon: "▥",
  },
  {
    id: "owner-workforce-settings",
    label: "Settings",
    href: "/owner/workforce/settings",
    icon: "✦",
  },
];
