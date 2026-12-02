
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  allPermissions,
  createCustomRole,
  type OrganizationRole,
  type Permission,
} from "../../data/roles";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type RoleEditorProps = {
  role?: OrganizationRole;
  availableRoles?: OrganizationRole[];
  onSave: (role: OrganizationRole) => void;
  onCancel?: () => void;
  canManageRoles?: boolean;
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
// MAIN COMPONENT
// ============================================

export default function RoleEditor({
  role,
  availableRoles = [],
  onSave,
  onCancel,
  canManageRoles = false,
}: RoleEditorProps) {
  const [name, setName] = useState(role?.name ?? "");

  const [description, setDescription] = useState(
    role?.description ?? ""
  );

  const [color, setColor] = useState(
    role?.color ?? "#64748b"
  );

  const [position, setPosition] = useState(
    role?.position ?? 20
  );

  const [permissions, setPermissions] = useState<Permission[]>(
    role?.permissions ?? []
  );

  const [isDefault, setIsDefault] = useState(
    role?.isDefault ?? false
  );

  const [errorMessage, setErrorMessage] = useState("");

  // ============================================
  // RESET WHEN SWITCHING ROLES
  // ============================================

  useEffect(() => {
    setName(role?.name ?? "");
    setDescription(role?.description ?? "");
    setColor(role?.color ?? "#64748b");
    setPosition(role?.position ?? 20);
    setPermissions([...(role?.permissions ?? [])]);
    setIsDefault(role?.isDefault ?? false);
    setErrorMessage("");
  }, [role]);

  // ============================================
  // PERMISSION CHECKS
  // ============================================

  const isProtectedRole = role?.isSystem ?? false;

  const canEdit = canManageRoles && !isProtectedRole;

  // ============================================
  // PERMISSION TOGGLE
  // ============================================

  function togglePermission(permission: Permission) {
    if (!canEdit) return;

    setPermissions((previous) =>
      previous.includes(permission)
        ? previous.filter((item) => item !== permission)
        : [...previous, permission]
    );
  }

  // ============================================
  // SAVE ROLE
  // ============================================

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!canEdit) {
      setErrorMessage(
        "You do not have permission to edit this role."
      );
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setErrorMessage("Role name is required.");
      return;
    }

    const duplicateName = availableRoles.some(
      (existingRole) =>
        existingRole.name.toLowerCase() ===
          trimmedName.toLowerCase() &&
        existingRole.id !== role?.id
    );

    if (duplicateName) {
      setErrorMessage(
        "Another role already uses this name."
      );
      return;
    }

    if (
      !Number.isInteger(position) ||
      position < 1 ||
      position > 99
    ) {
      setErrorMessage(
        "Role hierarchy must be between 1 and 99."
      );
      return;
    }

    const updatedRole: OrganizationRole = role
      ? {
          ...role,
          name: trimmedName,
          description: description.trim(),
          color,
          position,
          permissions: [...permissions],
          isDefault,
        }
      : {
          ...createCustomRole(
            trimmedName,
            color,
            description.trim(),
            permissions,
            position
          ),
          isDefault,
        };

    onSave(updatedRole);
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
        {/* PAGE HEADER */}

        <header className="weaver-page-header">
          <div>
            <h1 className="weaver-page-title">
              {role ? "Edit Role" : "Create Role"}
            </h1>

            <p className="weaver-page-description">
              Configure a role's appearance, hierarchy,
              and permissions within Weaver.
            </p>
          </div>
        </header>

        {/* PROTECTED ROLE WARNING */}

        {isProtectedRole && (
          <p
            role="alert"
            className="weaver-message weaver-message-error"
          >
            This is a protected system role.
            Its settings cannot be edited here.
          </p>
        )}

        {!canManageRoles && (
          <p className="weaver-card-description">
            You do not have permission to manage roles.
          </p>
        )}

        {/* ROLE EDITOR FORM */}

        <form
          onSubmit={handleSubmit}
          className="weaver-form"
        >
          {/* ====================================
              ROLE INFORMATION
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Role Information
            </h2>

            <div className="weaver-form">
              {/* ROLE NAME */}

              <div className="weaver-form-group">
                <label
                  htmlFor="role-name"
                  className="weaver-label"
                >
                  Role Name
                </label>

                <input
                  id="role-name"
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="Example: Project Coordinator"
                  maxLength={50}
                  required
                  disabled={!canEdit}
                  className="weaver-input"
                />
              </div>

              {/* DESCRIPTION */}

              <div className="weaver-form-group">
                <label
                  htmlFor="role-description"
                  className="weaver-label"
                >
                  Description
                </label>

                <textarea
                  id="role-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Describe this role's responsibilities"
                  rows={4}
                  maxLength={300}
                  disabled={!canEdit}
                  className="weaver-textarea"
                />
              </div>

              {/* ROLE COLOR */}

              <div className="weaver-form-group">
                <label
                  htmlFor="role-color"
                  className="weaver-label"
                >
                  Role Color
                </label>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <input
                    id="role-color"
                    type="color"
                    value={color}
                    onChange={(event) =>
                      setColor(event.target.value)
                    }
                    disabled={!canEdit}
                    style={{
                      width: "50px",
                      height: "42px",
                      cursor: canEdit
                        ? "pointer"
                        : "not-allowed",
                    }}
                  />

                  <span className="weaver-detail-value">
                    {color.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ====================================
              ROLE PREVIEW
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Role Preview
            </h2>

            <span
              className="weaver-role-badge weaver-role-badge-large"
              style={{
                borderColor: color,
              }}
            >
              <span
                className="weaver-role-dot"
                style={{
                  backgroundColor: color,
                }}
                aria-hidden="true"
              />

              {name || "New Role"}
            </span>
          </section>

          {/* ====================================
              ROLE HIERARCHY
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Role Hierarchy
            </h2>

            <p className="weaver-card-description">
              Higher numbers indicate higher-ranking roles.
              Role hierarchy affects which roles managers
              may assign or modify.
            </p>

            <div className="weaver-form-group">
              <label
                htmlFor="role-position"
                className="weaver-label"
              >
                Hierarchy Level
              </label>

              <input
                id="role-position"
                type="number"
                min={1}
                max={99}
                step={1}
                value={position}
                onChange={(event) =>
                  setPosition(Number(event.target.value))
                }
                disabled={!canEdit}
                className="weaver-input"
              />
            </div>
          </section>

          {/* ====================================
              ROLE PERMISSIONS
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Permissions
            </h2>

            <p className="weaver-card-description">
              Select which actions members with this
              role are allowed to perform.
            </p>

            <div className="weaver-permission-grid">
              {allPermissions.map((permission) => (
                <label
                  key={permission}
                  className="weaver-permission-item"
                >
                  <input
                    type="checkbox"
                    className="weaver-checkbox"
                    checked={permissions.includes(
                      permission
                    )}
                    onChange={() =>
                      togglePermission(permission)
                    }
                    disabled={!canEdit}
                  />

                  <span className="weaver-permission-label">
                    {permissionLabels[permission]}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* ====================================
              DEFAULT ROLE
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Default Role
            </h2>

            <label className="weaver-permission-item">
              <input
                type="checkbox"
                className="weaver-checkbox"
                checked={isDefault}
                onChange={(event) =>
                  setIsDefault(event.target.checked)
                }
                disabled={!canEdit}
              />

              <span className="weaver-permission-label">
                Automatically assign this role
                to new organization members.
              </span>
            </label>
          </section>

          {/* ====================================
              ERROR MESSAGE
          ==================================== */}

          {errorMessage && (
            <p
              role="alert"
              className="weaver-message weaver-message-error"
            >
              {errorMessage}
            </p>
          )}

          {/* ====================================
              ACTION BUTTONS
          ==================================== */}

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
              {role ? "Save Changes" : "Create Role"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
