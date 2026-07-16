import type { ModuleConfig } from "../types";

const sharedRows = (noun: string): ModuleConfig["rows"] => [
  { id: "1", primary: `${noun} Alpha`, secondary: "ORA", status: "Live", meta: "Updated 2m ago" },
  { id: "2", primary: `${noun} Bravo`, secondary: "Avenue", status: "Pending", meta: "Updated 12m ago" },
  { id: "3", primary: `${noun} Charlie`, secondary: "Black Tape", status: "Attention", meta: "Updated 28m ago" },
  { id: "4", primary: `${noun} Delta`, secondary: "Group", status: "Ready", meta: "Updated 1h ago" },
];

const config = (title: string, eyebrow: string, description: string, noun: string): ModuleConfig => ({
  title,
  eyebrow,
  description,
  metrics: [
    { label: "Live now", value: "24", change: "+12%", tone: "positive" },
    { label: "Needs action", value: "7", change: "3 urgent", tone: "warning" },
    { label: "Completed", value: "186", change: "+18 today", tone: "neutral" },
    { label: "Risk", value: "2", change: "Open", tone: "danger" },
  ],
  rows: sharedRows(noun),
  actions: [`Create ${noun}`, "Export", "Assign", "Open command view"],
  filters: ["All venues", "ORA", "Avenue", "Black Tape"],
});

export const MODULES: Record<string, ModuleConfig> = {
  command: config("Command Center", "GROUP INTELLIGENCE", "Live cross venue operating picture for tonight.", "Command item"),
  calendar: config("Operations Calendar", "SCHEDULE CONTROL", "Events, staffing, campaigns, maintenance and venue deadlines.", "Calendar event"),
  reservations: config("Reservations", "BOOKING CONTROL", "Reservations, arrivals, deposits, spend and guest flow.", "Reservation"),
  "live-floor": config("Live Floor", "FLOOR & TABLES", "Real time table status, arrivals, spend and service pressure.", "Table"),
  "table-inventory": config("Table Inventory", "FLOOR & TABLES", "Manage sellable tables, minimum spend and availability.", "Inventory record"),
  "zones-sections": config("Zones & Sections", "FLOOR & TABLES", "Configure venue zones, service ownership and capacities.", "Zone"),
  "floor-plan-editor": config("Floor Plan Editor", "FLOOR & TABLES", "Build and publish interactive floor plans with version control.", "Floor object"),
  "staff-deployment": config("Staff Deployment", "FLOOR & TABLES", "Assign teams to zones, tables and service stations.", "Deployment"),
  "plan-versions": config("Plan Versions", "FLOOR & TABLES", "Compare, approve, publish and restore floor plan versions.", "Plan version"),
  "revenue-heatmaps": config("Revenue Heatmaps", "FLOOR & TABLES", "Visualize spend, occupancy and service performance by area.", "Heatmap insight"),
  "floor-settings": config("Floor Settings", "FLOOR & TABLES", "Control live floor behavior, alerts, thresholds and permissions.", "Setting"),
  "workforce-command": config("Workforce Command", "STAFF", "Tonight's staffing health across all venues and departments.", "Workforce alert"),
  "team-directory": config("Team Directory", "STAFF", "Profiles, contracts, venue access, skills and employment status.", "Team member"),
  "departments-roles": config("Departments & Roles", "STAFF", "Design operating departments, roles and permission boundaries.", "Role"),
  "schedule-rotas": config("Schedule & Rotas", "STAFF", "Build shifts, detect gaps and publish team schedules.", "Shift"),
  attendance: config("Attendance", "STAFF", "Clock ins, lateness, absence, corrections and attendance risk.", "Attendance record"),
  "live-deployment": config("Live Deployment", "STAFF", "Track every staff member's current assignment and status.", "Live assignment"),
  "tasks-checklists": config("Tasks & Checklists", "STAFF", "Opening, service, closing and compliance execution.", "Task"),
  performance: config("Performance", "STAFF", "Service quality, sales, reliability and coaching signals.", "Performance record"),
  "payroll-inputs": config("Payroll Inputs", "STAFF", "Approved hours, adjustments, bonuses and deductions.", "Payroll input"),
  "uniforms-assets": config("Uniforms & Assets", "STAFF", "Issue, track and recover uniforms, devices and equipment.", "Asset assignment"),
  "documents-compliance": config("Documents & Compliance", "STAFF", "IDs, visas, certificates, expiries and compliance status.", "Document"),
  "time-off": config("Time Off", "STAFF", "Leave requests, balances, coverage impact and approvals.", "Leave request"),
  training: config("Training", "STAFF", "Training paths, completion, assessments and certifications.", "Training item"),
  "workforce-reports": config("Workforce Reports", "STAFF", "Cross venue workforce analytics and exportable reports.", "Report"),
  "staff-settings": config("Staff Settings", "STAFF", "Configure attendance, scheduling, approvals and staff permissions.", "Setting"),
  promoters: config("Promoters", "GROWTH OPERATIONS", "Promoter performance, guest lists, quotas, commissions and links.", "Promoter"),
  approvals: config("Approvals", "CONTROL QUEUE", "Central decision queue for spend, access, staffing and operations.", "Approval"),
  incidents: config("Incidents", "RISK CONTROL", "Log, triage, investigate and close operational incidents.", "Incident"),
  "social-command": config("Social Command", "AUDIENCE INTELLIGENCE", "Campaigns, content, inbox, mentions and venue reputation.", "Social item"),
  reports: config("Reports", "GROUP INTELLIGENCE", "Executive reporting across revenue, guests, staff and operations.", "Report"),
};

export function getModuleConfig(key: string): ModuleConfig {
  return MODULES[key] ?? config("NightOps Module", "OPERATIONS", "Operational workspace.", "Record");
}
