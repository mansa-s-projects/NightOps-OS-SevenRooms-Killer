"use client";

import { useState, useMemo } from "react";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

// Role type and data
interface RoleRow extends TableRow {
  id: string;
  roleKey: string;
  role: string;
  description: string;
  usersCount: number;
  basePermissions: string;
  customPermissions: string;
  twoFactorRequired: boolean;
}

const ROLES: RoleRow[] = [
  {
    id: "1",
    roleKey: "platform_owner",
    role: "Platform Owner",
    description: "Full system access across all properties",
    usersCount: 2,
    basePermissions: "admin",
    customPermissions: "All",
    twoFactorRequired: true,
  },
  {
    id: "2",
    roleKey: "organization_owner",
    role: "Organization Owner",
    description: "Full organization management",
    usersCount: 1,
    basePermissions: "admin",
    customPermissions: "Organization-wide",
    twoFactorRequired: true,
  },
  {
    id: "3",
    roleKey: "group_executive",
    role: "Group Executive",
    description: "Strategic planning and financial oversight",
    usersCount: 3,
    basePermissions: "approver",
    customPermissions: "Financial, Reporting",
    twoFactorRequired: true,
  },
  {
    id: "4",
    roleKey: "general_manager",
    role: "General Manager",
    description: "Complete venue management and operations",
    usersCount: 4,
    basePermissions: "admin",
    customPermissions: "Venue-level",
    twoFactorRequired: true,
  },
  {
    id: "5",
    roleKey: "duty_manager",
    role: "Duty Manager",
    description: "Evening/night operations management",
    usersCount: 8,
    basePermissions: "editor",
    customPermissions: "Operations, Staff",
    twoFactorRequired: true,
  },
  {
    id: "6",
    roleKey: "supervisor",
    role: "Supervisor",
    description: "Section supervision and quality control",
    usersCount: 12,
    basePermissions: "editor",
    customPermissions: "Section-level",
    twoFactorRequired: false,
  },
  {
    id: "7",
    roleKey: "department_head",
    role: "Department Head",
    description: "Department operations and staff management",
    usersCount: 6,
    basePermissions: "editor",
    customPermissions: "Department",
    twoFactorRequired: false,
  },
  {
    id: "8",
    roleKey: "finance",
    role: "Finance",
    description: "Financial records, reporting and reconciliation",
    usersCount: 3,
    basePermissions: "editor",
    customPermissions: "Financial",
    twoFactorRequired: true,
  },
  {
    id: "9",
    roleKey: "hr",
    role: "HR",
    description: "Human resources and staff records",
    usersCount: 2,
    basePermissions: "editor",
    customPermissions: "Personnel",
    twoFactorRequired: true,
  },
  {
    id: "10",
    roleKey: "head_hostess",
    role: "Head Hostess",
    description: "Guest experience and reservation management",
    usersCount: 3,
    basePermissions: "editor",
    customPermissions: "Reservations",
    twoFactorRequired: false,
  },
  {
    id: "11",
    roleKey: "hostess",
    role: "Hostess",
    description: "Guest reception and seating",
    usersCount: 8,
    basePermissions: "viewer",
    customPermissions: "Guest-facing",
    twoFactorRequired: false,
  },
  {
    id: "12",
    roleKey: "waiter",
    role: "Waiter",
    description: "Table service and order management",
    usersCount: 24,
    basePermissions: "viewer",
    customPermissions: "Orders",
    twoFactorRequired: false,
  },
  {
    id: "13",
    roleKey: "runner",
    role: "Runner",
    description: "Kitchen to table delivery coordination",
    usersCount: 12,
    basePermissions: "viewer",
    customPermissions: "Kitchen",
    twoFactorRequired: false,
  },
  {
    id: "14",
    roleKey: "bartender",
    role: "Bartender",
    description: "Bar operations and inventory",
    usersCount: 14,
    basePermissions: "viewer",
    customPermissions: "Bar",
    twoFactorRequired: false,
  },
  {
    id: "15",
    roleKey: "cashier",
    role: "Cashier",
    description: "Payment processing and reconciliation",
    usersCount: 6,
    basePermissions: "editor",
    customPermissions: "Transactions",
    twoFactorRequired: true,
  },
  {
    id: "16",
    roleKey: "security_manager",
    role: "Security Manager",
    description: "Security operations and incident management",
    usersCount: 2,
    basePermissions: "editor",
    customPermissions: "Security",
    twoFactorRequired: true,
  },
  {
    id: "17",
    roleKey: "security",
    role: "Security",
    description: "Access control and incident response",
    usersCount: 8,
    basePermissions: "viewer",
    customPermissions: "Security protocols",
    twoFactorRequired: false,
  },
  {
    id: "18",
    roleKey: "promoter",
    role: "Promoter",
    description: "Guest promotion and list management",
    usersCount: 6,
    basePermissions: "viewer",
    customPermissions: "Promotions",
    twoFactorRequired: false,
  },
  {
    id: "19",
    roleKey: "auditor",
    role: "Auditor",
    description: "Compliance and operations auditing",
    usersCount: 1,
    basePermissions: "viewer",
    customPermissions: "Audit trails",
    twoFactorRequired: true,
  },
];

const PERMISSION_TEMPLATES = [
  { key: "viewer", label: "Viewer", description: "Read-only access" },
  { key: "editor", label: "Editor", description: "Read and modify" },
  { key: "approver", label: "Approver", description: "Can approve actions" },
  { key: "admin", label: "Admin", description: "Full control" },
];

export default function AccessControlPage() {
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [expandedRLS, setExpandedRLS] = useState(false);
  const [twoFactorToggles, setTwoFactorToggles] = useState<Record<string, boolean>>(
    ROLES.reduce((acc, role) => ({ ...acc, [role.roleKey]: role.twoFactorRequired }), {})
  );

  const filteredRoles = useMemo(
    () =>
      ROLES.filter(
        (role) =>
          role.role.toLowerCase().includes(filter.toLowerCase()) ||
          role.description.toLowerCase().includes(filter.toLowerCase()) ||
          role.roleKey.toLowerCase().includes(filter.toLowerCase())
      ),
    [filter]
  );

  const getRoleColor = (basePermission: string): string => {
    const colors: Record<string, string> = {
      admin: "#eb5b5b",
      approver: "#e4a94d",
      editor: "#57c98a",
      viewer: "#788080",
    };
    return colors[basePermission] || "#788080";
  };

  const columns: TableColumn[] = [
    { key: "role", label: "ROLE", width: "180px" },
    { key: "description", label: "DESCRIPTION", width: "220px" },
    { key: "usersCount", label: "USERS", width: "70px", align: "center" },
    { key: "basePermissions", label: "BASE PERMISSIONS", width: "140px", align: "center" },
    { key: "customPermissions", label: "CUSTOM PERMISSIONS", width: "160px" },
    { key: "twoFactor", label: "2FA", width: "60px", align: "center" },
    { key: "actions", label: "ACTIONS", width: "150px", align: "center" },
  ];

  const columnsDisplay: TableColumn[] = [
    { key: "role", label: "ROLE", width: "160px" },
    { key: "description", label: "DESCRIPTION", width: "200px" },
    { key: "usersCount", label: "USERS", width: "60px", align: "center" },
    { key: "basePermissions", label: "BASE", width: "100px", align: "center" },
    { key: "customPermissions", label: "CUSTOM", width: "140px" },
    { key: "twoFactor", label: "2FA", width: "50px", align: "center" },
    { key: "actions", label: "ACTIONS", width: "100px", align: "center" },
  ];

  return (
    <main className="app-shell" style={{ "--accent": "#d8aa55" } as React.CSSProperties}>
      <div className="access-control-page">
        <section className="access-header">
          <div className="access-header-title">
            <h1>Access Control</h1>
            <p>Manage user roles, permissions, and security settings across NightOps</p>
          </div>
          <div className="access-header-controls">
            <input
              type="text"
              placeholder="Search roles..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="access-search"
            />
          </div>
        </section>

        {/* RLS Protection Section */}
        <section className="rls-section">
          <div className="rls-header">
            <div className="rls-title">
              <h3>Row-Level Security (RLS)</h3>
              <button
                className="rls-toggle-btn"
                onClick={() => setExpandedRLS(!expandedRLS)}
              >
                {expandedRLS ? "Hide" : "Learn more"} →
              </button>
            </div>
          </div>
          {expandedRLS && (
            <div className="rls-details">
              <div className="rls-info">
                <h4>What is Row-Level Security?</h4>
                <p>
                  Row-Level Security (RLS) ensures users can only access data relevant to their role and venue.
                  This is enforced at the database level, preventing unauthorized access regardless of application logic.
                </p>
              </div>
              <div className="rls-rules">
                <h4>RLS Rules Applied</h4>
                <ul>
                  <li>
                    <strong>Platform Owner:</strong> Access to all rows across all organizations
                  </li>
                  <li>
                    <strong>Organization Owner:</strong> Access to all rows within their organization
                  </li>
                  <li>
                    <strong>General Manager:</strong> Access to venue and section-level data only
                  </li>
                  <li>
                    <strong>Duty Manager:</strong> Access to shift-specific and section data
                  </li>
                  <li>
                    <strong>Staff:</strong> Access to personal records and assigned sections only
                  </li>
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Roles Table */}
        <section className="roles-table-section">
          <Table
            columns={columnsDisplay}
            rows={filteredRoles}
            title={`Security Roles (${filteredRoles.length})`}
            subtitle="Configure role-based access control and permissions"
            compact={false}
            striped={true}
            renderCell={(row: RoleRow, column) => {
              if (column.key === "usersCount") {
                return <span className="users-badge">{row.usersCount}</span>;
              }
              if (column.key === "basePermissions") {
                const color = getRoleColor(row.basePermissions);
                return (
                  <span
                    className="permission-badge"
                    style={{ borderColor: color, color: color }}
                  >
                    {row.basePermissions.charAt(0).toUpperCase() + row.basePermissions.slice(1)}
                  </span>
                );
              }
              if (column.key === "twoFactor") {
                return (
                  <span className={`two-fa-indicator ${twoFactorToggles[row.roleKey] ? "enabled" : "disabled"}`}>
                    {twoFactorToggles[row.roleKey] ? "✓" : "—"}
                  </span>
                );
              }
              if (column.key === "actions") {
                return (
                  <div className="role-actions">
                    <button
                      className="action-btn edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRole(row.roleKey);
                      }}
                      title="Edit role"
                    >
                      Edit
                    </button>
                  </div>
                );
              }
              return row[column.key] ?? "—";
            }}
            onRowClick={(row: RoleRow) => setSelectedRole(row.roleKey)}
          />
        </section>

        {/* Permission Templates Reference */}
        <section className="permission-templates">
          <div className="templates-header">
            <h3>Permission Templates</h3>
            <p>Base permission levels available for roles</p>
          </div>
          <div className="templates-grid">
            {PERMISSION_TEMPLATES.map((template) => (
              <div key={template.key} className="template-card">
                <div className="template-level">{template.label}</div>
                <p>{template.description}</p>
                <div className="template-details">
                  <small>
                    {template.key === "viewer" && "Read-only access to assigned data"}
                    {template.key === "editor" && "Can view, create, and modify data"}
                    {template.key === "approver" &&
                      "Can approve or reject actions pending review"}
                    {template.key === "admin" && "Unrestricted access within scope"}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2FA Management Section */}
        <section className="two-fa-section">
          <div className="two-fa-header">
            <h3>Two-Factor Authentication (2FA)</h3>
            <p>Roles marked below require 2FA for enhanced security</p>
          </div>
          <div className="two-fa-grid">
            {ROLES.filter((r) => r.twoFactorRequired).map((role) => (
              <div key={role.roleKey} className="two-fa-toggle-item">
                <div className="toggle-label">
                  <strong>{role.role}</strong>
                  <small>{role.usersCount} users</small>
                </div>
                <div className="toggle-switch">
                  <input
                    type="checkbox"
                    id={`2fa-${role.roleKey}`}
                    checked={twoFactorToggles[role.roleKey] ?? true}
                    onChange={(e) =>
                      setTwoFactorToggles({
                        ...twoFactorToggles,
                        [role.roleKey]: e.target.checked,
                      })
                    }
                  />
                  <label htmlFor={`2fa-${role.roleKey}`}></label>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Modal for Detailed Role Editing */}
        {selectedRole && (
          <RoleDetailModal
            role={ROLES.find((r) => r.roleKey === selectedRole)!}
            onClose={() => setSelectedRole(null)}
            twoFactorEnabled={twoFactorToggles[selectedRole] ?? true}
            onTwoFactorToggle={(enabled) =>
              setTwoFactorToggles({ ...twoFactorToggles, [selectedRole]: enabled })
            }
          />
        )}
      </div>
    </main>
  );
}

function RoleDetailModal({
  role,
  onClose,
  twoFactorEnabled,
  onTwoFactorToggle,
}: {
  role: RoleRow;
  onClose: () => void;
  twoFactorEnabled: boolean;
  onTwoFactorToggle: (enabled: boolean) => void;
}) {
  const [selectedTemplate, setSelectedTemplate] = useState(role.basePermissions);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{role.role}</h2>
            <p>{role.description}</p>
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-section">
            <h4>Role Information</h4>
            <div className="modal-info-grid">
              <div className="info-item">
                <label>Role ID</label>
                <code>{role.roleKey}</code>
              </div>
              <div className="info-item">
                <label>Active Users</label>
                <strong>{role.usersCount}</strong>
              </div>
              <div className="info-item">
                <label>Status</label>
                <span className="status-active">Active</span>
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>Base Permissions</h4>
            <div className="permission-selector">
              {PERMISSION_TEMPLATES.map((template) => (
                <label key={template.key} className="permission-option">
                  <input
                    type="radio"
                    name="permission"
                    value={template.key}
                    checked={selectedTemplate === template.key}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                  />
                  <span className="permission-label">
                    <strong>{template.label}</strong>
                    <small>{template.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="modal-section">
            <h4>Security Settings</h4>
            <div className="security-setting">
              <div className="setting-label">
                <strong>Two-Factor Authentication</strong>
                <small>Required for sensitive operations</small>
              </div>
              <div className="toggle-switch large">
                <input
                  type="checkbox"
                  id={`modal-2fa-${role.roleKey}`}
                  checked={twoFactorEnabled}
                  onChange={(e) => onTwoFactorToggle(e.target.checked)}
                />
                <label htmlFor={`modal-2fa-${role.roleKey}`}></label>
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>Assigned Permissions</h4>
            <div className="permissions-list">
              {role.customPermissions === "All" ? (
                <div className="permission-item all-permissions">
                  <span className="permission-name">All Permissions</span>
                </div>
              ) : (
                role.customPermissions.split(", ").map((perm, idx) => (
                  <div key={idx} className="permission-item">
                    <span className="permission-icon">✓</span>
                    <span className="permission-name">{perm}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="modal-section rls-info-modal">
            <h4>Row-Level Security Status</h4>
            <p className="rls-status-text">
              This role has RLS rules configured at the database level. User access is
              automatically restricted based on their assigned venues and departments.
            </p>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={onClose}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
