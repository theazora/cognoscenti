
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  allPermissions,
  type OrganizationRole,
  type Permission,
} from "../../data/roles";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type RolePermissionsProps = {
  role: OrganizationRole;
  onSave: (updatedRole: OrganizationRole) => void;
  onCancel?: () => void;
  canManagePermissions?: boolean;
  allowedPermissions?: Permission[];
};

// ============================================
// PERMISSION LABELS
// ============================================

const permissionLabels: Record<Permission, string> = {
  manage_organization: "Manage Organization",
  manage_roles: "Manage Roles",
  assign_roles: "Assign Roles",
  manage_members: "Manage Members",
  edit_own_profile: "Edit Own Profile",
  edit_member_profiles: "Edit Member Profiles",
  view_directory: "View Member Directory",
  manage_teams: "Manage Teams",
  manage_meetings: "Manage Meetings",
  manage_attendance: "Manage Attendance",
  view_attendance: "View Attendance",
  manage_documents: "Manage Documents",
  view_documents: "View Documents",
  manage_announcements: "Manage Announcements",
  moderate_discussions: "Moderate Discussions",
};

// ============================================
// PERMISSION CATEGORIES
// ============================================

const categories: {
  title: string;
  permissions: Permission[];
}[] = [
  {
    title: "Organization",
    permissions: [
      "manage_organization",
      "manage_members",
      "manage_teams",
      "view_directory",
    ],
  },
  {
    title: "Roles and Permissions",
    permissions: [
      "manage_roles",
      "assign_roles",
    ],
  },
  {
    title: "Profiles",
    permissions: [
      "edit_own_profile",
      "edit_member_profiles",
    ],
  },
  {
    title: "Meetings and Attendance",
    permissions: [
      "manage_meetings",
      "manage_attendance",
      "view_attendance",
    ],
  },
  {
    title: "Documents and Communication",
    permissions: [
      "manage_documents",
      "view_documents",
      "manage_announcements",
      "moderate_discussions",
    ],
  },
];

// ============================================
// MAIN COMPONENT
// ============================================

export default function RolePermissions({
  role,
  onSave,
  onCancel,
  canManagePermissions = false,
  allowedPermissions,
}: RolePermissionsProps) {
  const [selectedPermissions, setSelectedPermissions] =
    useState<Permission[]>([...role.permissions]);

  const [error, setError] = useState("");

  // Reset selections when switching roles.
  useEffect(() => {
    setSelectedPermissions([...role.permissions]);
    setError("");
  }, [role]);

  // ============================================
  // PERMISSION CHECKS
  // ============================================

  const canEdit =
    canManagePermissions && !role.isSystem;

  function canChange(permission: Permission): boolean {
    return (
      canEdit &&
      (!allowedPermissions ||
        allowedPermissions.includes(permission))
    );
  }

  // ============================================
  // TOGGLE PERMISSION
  // ============================================

  function togglePermission(permission: Permission) {
    if (!canChange(permission)) return;

    setSelectedPermissions((previous) =>
      previous.includes(permission)
        ? previous.filter((item) => item !== permission)
        : [...previous, permission]
    );

    setError("");
  }

  // ============================================
  // SAVE PERMISSIONS
  // ============================================

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canEdit) {
      setError("You cannot edit this role.");
      return;
    }

    const changedPermissions = allPermissions.filter(
      (permission) =>
        role.permissions.includes(permission) !==
        selectedPermissions.includes(permission)
    );

    if (
      changedPermissions.some(
        (permission) => !canChange(permission)
      )
    ) {
      setError("You cannot change these permissions.");
      return;
    }

    onSave({
      ...role,
      permissions: [...selectedPermissions],
    });
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div
        className="weaver-container"
        style={{ maxWidth: "850px" }}
      >
        <form
          onSubmit={handleSave}
          className="weaver-form"
        >
          {/* PAGE HEADER */}

          <header className="weaver-page-header">
            <div>
              <h1 className="weaver-page-title">
                Role Permissions
              </h1>

              <p className="weaver-page-description">
                Review and manage the permissions
                assigned to an organizational role.
              </p>
            </div>
          </header>

          {/* ROLE INFORMATION */}

          <section className="weaver-card">
            <div className="weaver-role-info">
              <span
                className="weaver-role-color"
                style={{
                  backgroundColor: role.color,
                }}
                aria-hidden="true"
              />

              <h2 className="weaver-role-name">
                {role.name}
              </h2>
            </div>

            <p className="weaver-card-description">
              {role.description}
            </p>

            <p className="weaver-role-meta">
              {selectedPermissions.length} of{" "}
              {allPermissions.length} permissions enabled
            </p>

            {/* PROTECTED ROLE WARNING */}

            {role.isSystem && (
              <p
                role="status"
                className="weaver-message"
              >
                This is a protected system role.
                Its permissions cannot be edited here.
              </p>
            )}

            {!canManagePermissions && (
              <p className="weaver-card-description">
                You do not have permission to manage
                this role's permissions.
              </p>
            )}
          </section>

          {/* PERMISSION CATEGORIES */}

          {categories.map((category) => (
            <section
              key={category.title}
              className="weaver-card"
            >
              <h2 className="weaver-section-title">
                {category.title}
              </h2>

              <div className="weaver-permission-list">
                {category.permissions.map((permission) => {
                  const editable = canChange(permission);

                  return (
                    <label
                      key={permission}
                      className="weaver-permission-item"
                    >
                      <input
                        type="checkbox"
                        className="weaver-checkbox"
                        checked={selectedPermissions.includes(
                          permission
                        )}
                        disabled={!editable}
                        onChange={() =>
                          togglePermission(permission)
                        }
                      />

                      <span className="weaver-permission-label">
                        {permissionLabels[permission]}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}

          {/* ERROR MESSAGE */}

          {error && (
            <p
              role="alert"
              className="weaver-message weaver-message-error"
            >
              {error}
            </p>
          )}

          {/* ACTION BUTTONS */}

          <div className="weaver-form-actions">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="weaver-btn"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={!canEdit}
              className="weaver-btn weaver-btn-primary"
            >
              Save Permissions
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
