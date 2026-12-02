
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  defaultRoles,
  getHighestRole,
  hasPermission,
  type OrganizationRole,
} from "../../data/roles";

import type { UserProfile } from "../../data/profiles";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type RoleAssignmentProps = {
  member: UserProfile;
  currentUser: UserProfile;
  availableRoles?: OrganizationRole[];
  onSave: (updatedMember: UserProfile) => void;
  onCancel?: () => void;
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function RoleAssignment({
  member,
  currentUser,
  availableRoles = defaultRoles,
  onSave,
  onCancel,
}: RoleAssignmentProps) {
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(
    () => [...member.roleIds]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Reset selections when switching members.
  useEffect(() => {
    setSelectedRoleIds([...member.roleIds]);
    setSearchQuery("");
    setErrorMessage("");
  }, [member]);

  // ============================================
  // PERMISSION CHECKS
  // ============================================

  const canAssign = hasPermission(
    currentUser.roleIds,
    "assign_roles",
    availableRoles
  );

  const highestManagerRole = getHighestRole(
    currentUser.roleIds,
    availableRoles
  );

  const managerPosition = highestManagerRole?.position ?? 0;

  const memberHighestRole = getHighestRole(
    member.roleIds,
    availableRoles
  );

  const isSelf = currentUser.id === member.id;

  // Prevent assigning roles at or above the
  // current manager's highest organizational role.

  function canModifyRole(role: OrganizationRole): boolean {
    if (!canAssign || isSelf) {
      return false;
    }

    if (role.id === "owner") {
      return false;
    }

    if (role.isSystem && role.id === "member") {
      return false;
    }

    if (role.position >= managerPosition) {
      return false;
    }

    // Prevent changes to members who outrank
    // or equal the current manager.

    if (
      memberHighestRole &&
      memberHighestRole.position >= managerPosition
    ) {
      return false;
    }

    return true;
  }

  // ============================================
  // SEARCH AND SORT ROLES
  // ============================================

  const filteredRoles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return [...availableRoles]
      .filter(
        (role) =>
          role.name.toLowerCase().includes(query) ||
          role.description.toLowerCase().includes(query)
      )
      .sort((a, b) => b.position - a.position);
  }, [availableRoles, searchQuery]);

  // ============================================
  // TOGGLE ROLE
  // ============================================

  function toggleRole(role: OrganizationRole) {
    if (!canModifyRole(role)) {
      return;
    }

    setSelectedRoleIds((previous) =>
      previous.includes(role.id)
        ? previous.filter((id) => id !== role.id)
        : [...previous, role.id]
    );

    setErrorMessage("");
  }

  // ============================================
  // SAVE ROLE ASSIGNMENTS
  // ============================================

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canAssign || isSelf) {
      setErrorMessage(
        "You do not have permission to change these roles."
      );
      return;
    }

    const previousRoles = new Set(member.roleIds);
    const nextRoles = new Set(selectedRoleIds);

    const changedRoleIds = [
      ...new Set([
        ...member.roleIds,
        ...selectedRoleIds,
      ]),
    ].filter(
      (roleId) =>
        previousRoles.has(roleId) !== nextRoles.has(roleId)
    );

    const unauthorizedChange = changedRoleIds.some(
      (roleId) => {
        const role = availableRoles.find(
          (item) => item.id === roleId
        );

        return !role || !canModifyRole(role);
      }
    );

    if (unauthorizedChange) {
      setErrorMessage(
        "One or more role changes are not permitted."
      );
      return;
    }

    const updatedMember: UserProfile = {
      ...member,
      roleIds: [...selectedRoleIds],
      updatedAt: new Date().toISOString(),
    };

    onSave(updatedMember);
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div
        className="weaver-container"
        style={{ maxWidth: "800px" }}
      >
        {/* PAGE HEADER */}

        <header className="weaver-page-header">
          <div>
            <h1 className="weaver-page-title">
              Assign Member Roles
            </h1>

            <p className="weaver-page-description">
              Manage organizational roles and responsibilities
              for individual members.
            </p>
          </div>
        </header>

        {/* MEMBER INFORMATION */}

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            {member.name}
          </h2>

          <p className="weaver-member-username">
            @{member.username}
          </p>

          <p className="weaver-member-position">
            {member.position || "Organization Member"}

            {member.department
              ? ` | ${member.department}`
              : ""}
          </p>
        </section>

        {/* ROLE ASSIGNMENT FORM */}

        <form
          onSubmit={handleSubmit}
          className="weaver-form"
        >
          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Available Roles
            </h2>

            {/* ROLE SEARCH */}

            <div className="weaver-form-group">
              <label
                htmlFor="role-search"
                className="weaver-label"
              >
                Search roles
              </label>

              <input
                id="role-search"
                type="search"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                placeholder="Search by name or description"
                className="weaver-input"
              />
            </div>

            {/* ROLE LIST */}

            <div
              className="weaver-permission-list"
              style={{ marginTop: "20px" }}
            >
              {filteredRoles.map((role) => {
                const checked =
                  selectedRoleIds.includes(role.id);

                const editable = canModifyRole(role);

                return (
                  <label
                    key={role.id}
                    className="weaver-permission-item"
                    style={{
                      borderColor: checked
                        ? role.color
                        : undefined,
                    }}
                  >
                    {/* ROLE CHECKBOX */}

                    <input
                      type="checkbox"
                      className="weaver-checkbox"
                      checked={checked}
                      disabled={!editable}
                      onChange={() => toggleRole(role)}
                    />

                    {/* ROLE COLOR */}

                    <span
                      className="weaver-role-dot"
                      style={{
                        backgroundColor: role.color,
                        width: "12px",
                        height: "12px",
                      }}
                      aria-hidden="true"
                    />

                    {/* ROLE DETAILS */}

                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <strong className="weaver-permission-label">
                        {role.name}
                      </strong>

                      <span
                        className="weaver-permission-description"
                        style={{ display: "block" }}
                      >
                        {role.description}
                      </span>
                    </span>

                    {/* HIERARCHY LEVEL */}

                    <span className="weaver-role-meta">
                      Level {role.position}
                    </span>
                  </label>
                );
              })}

              {filteredRoles.length === 0 && (
                <p className="weaver-card-description">
                  No matching roles found.
                </p>
              )}
            </div>
          </section>

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <p
              role="alert"
              className="weaver-message weaver-message-error"
            >
              {errorMessage}
            </p>
          )}

          {/* PERMISSION NOTICES */}

          {!canAssign && (
            <p className="weaver-card-description">
              You do not have permission to assign roles.
            </p>
          )}

          {isSelf && (
            <p className="weaver-card-description">
              You cannot change your own roles.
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
              disabled={!canAssign || isSelf}
              className="weaver-btn weaver-btn-primary"
            >
              Save Roles
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
