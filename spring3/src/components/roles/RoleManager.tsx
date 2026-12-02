
import { useState } from "react";

import {
  defaultRoles,
  hasPermission,
  sortRolesByHierarchy,
  type OrganizationRole,
} from "../../data/roles";

import type { UserProfile } from "../../data/profiles";

import RoleEditor from "./RoleEditor";
import RoleAssignment from "./RoleAssignment";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type RoleManagerProps = {
  currentUser: UserProfile;
  members?: UserProfile[];
  initialRoles?: OrganizationRole[];

  onRolesChange?: (roles: OrganizationRole[]) => void;
  onMembersChange?: (members: UserProfile[]) => void;
};

type ManagerView = "list" | "create" | "edit" | "assign";

// ============================================
// MAIN COMPONENT
// ============================================

export default function RoleManager({
  currentUser,
  members = [],
  initialRoles = defaultRoles,
  onRolesChange,
  onMembersChange,
}: RoleManagerProps) {
  const [roles, setRoles] = useState<OrganizationRole[]>(
    () => [...initialRoles]
  );

  const [memberList, setMemberList] = useState<UserProfile[]>(
    () => [...members]
  );

  const [view, setView] = useState<ManagerView>("list");

  const [selectedRole, setSelectedRole] =
    useState<OrganizationRole | undefined>();

  const [selectedMember, setSelectedMember] =
    useState<UserProfile | undefined>();

  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // ============================================
  // PERMISSIONS
  // ============================================

  const canManageRoles = hasPermission(
    currentUser.roleIds,
    "manage_roles",
    roles
  );

  const canAssignRoles = hasPermission(
    currentUser.roleIds,
    "assign_roles",
    roles
  );

  // ============================================
  // ROLE FILTERING
  // ============================================

  const filteredRoles = sortRolesByHierarchy(roles).filter(
    (role) => {
      const query = searchQuery.trim().toLowerCase();

      return (
        role.name.toLowerCase().includes(query) ||
        role.description.toLowerCase().includes(query)
      );
    }
  );

  // ============================================
  // ROLE MANAGEMENT
  // ============================================

  function handleSaveRole(updatedRole: OrganizationRole) {
    if (!canManageRoles) {
      setErrorMessage("You cannot manage roles.");
      return;
    }

    const existingRole = roles.find(
      (role) => role.id === updatedRole.id
    );

    if (existingRole?.isSystem) {
      setErrorMessage(
        "Protected system roles cannot be edited."
      );
      return;
    }

    const updatedRoles = existingRole
      ? roles.map((role) =>
          role.id === updatedRole.id ? updatedRole : role
        )
      : [...roles, updatedRole];

    setRoles(updatedRoles);
    onRolesChange?.(updatedRoles);

    setSelectedRole(undefined);
    setErrorMessage("");
    setView("list");
  }

  // ============================================
  // DELETE ROLE
  // ============================================

  function handleDeleteRole(role: OrganizationRole) {
    if (!canManageRoles || role.isSystem) {
      setErrorMessage(
        "You cannot delete this role."
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete the "${role.name}" role? This will also remove it from assigned members.`
    );

    if (!confirmed) {
      return;
    }

    const updatedRoles = roles.filter(
      (item) => item.id !== role.id
    );

    const updatedMembers = memberList.map((member) => ({
      ...member,
      roleIds: member.roleIds.filter(
        (roleId) => roleId !== role.id
      ),
    }));

    setRoles(updatedRoles);
    setMemberList(updatedMembers);

    onRolesChange?.(updatedRoles);
    onMembersChange?.(updatedMembers);

    setErrorMessage("");
  }

  // ============================================
  // MEMBER ROLE ASSIGNMENT
  // ============================================

  function handleSaveMember(updatedMember: UserProfile) {
    const updatedMembers = memberList.map((member) =>
      member.id === updatedMember.id
        ? updatedMember
        : member
    );

    setMemberList(updatedMembers);
    onMembersChange?.(updatedMembers);

    setSelectedMember(undefined);
    setErrorMessage("");
    setView("list");
  }

  // ============================================
  // ROLE EDITOR VIEW
  // ============================================

  if (view === "create" || view === "edit") {
    return (
      <RoleEditor
        role={view === "edit" ? selectedRole : undefined}
        availableRoles={roles}
        canManageRoles={canManageRoles}
        onSave={handleSaveRole}
        onCancel={() => {
          setSelectedRole(undefined);
          setView("list");
        }}
      />
    );
  }

  // ============================================
  // ROLE ASSIGNMENT VIEW
  // ============================================

  if (view === "assign" && selectedMember) {
    return (
      <RoleAssignment
        member={selectedMember}
        currentUser={currentUser}
        availableRoles={roles}
        onSave={handleSaveMember}
        onCancel={() => {
          setSelectedMember(undefined);
          setView("list");
        }}
      />
    );
  }

  // ============================================
  // MAIN ROLE MANAGER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div
        className="weaver-container"
        style={{ maxWidth: "1000px" }}
      >
        {/* PAGE HEADER */}

        <header className="weaver-page-header">
          <div>
            <h1 className="weaver-page-title">
              Organization Roles
            </h1>

            <p className="weaver-page-description">
              Manage roles, hierarchy, permissions,
              and member assignments.
            </p>
          </div>

          {canManageRoles && (
            <button
              type="button"
              className="weaver-btn weaver-btn-primary"
              onClick={() => {
                setSelectedRole(undefined);
                setView("create");
              }}
            >
              + Create Role
            </button>
          )}
        </header>

        {/* ====================================
            ROLE SEARCH
        ==================================== */}

        <section className="weaver-card weaver-section">
          <div className="weaver-form-group">
            <label
              htmlFor="role-manager-search"
              className="weaver-label"
            >
              Search Roles
            </label>

            <input
              id="role-manager-search"
              type="search"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search by role name or description"
              className="weaver-input"
            />
          </div>
        </section>

        {/* ====================================
            ROLE HIERARCHY
        ==================================== */}

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Role Hierarchy
          </h2>

          <p className="weaver-card-description">
            Roles are ordered from highest to lowest.
            Higher roles have greater authority
            within the organization.
          </p>

          <div className="weaver-role-hierarchy">
            {filteredRoles.map((role) => {
              const assignedCount = memberList.filter(
                (member) =>
                  member.roleIds.includes(role.id)
              ).length;

              return (
                <div
                  key={role.id}
                  className="weaver-role-card"
                >
                  {/* ROLE INFORMATION */}

                  <div className="weaver-role-info">
                    <span
                      className="weaver-role-color"
                      style={{
                        backgroundColor: role.color,
                      }}
                      aria-hidden="true"
                    />

                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "8px",
                        }}
                      >
                        <h3 className="weaver-role-name">
                          {role.name}
                        </h3>

                        {role.isSystem && (
                          <span className="weaver-role-meta">
                            System
                          </span>
                        )}

                        {role.isDefault && (
                          <span className="weaver-role-meta">
                            Default
                          </span>
                        )}
                      </div>

                      <p className="weaver-card-description">
                        {role.description}
                      </p>

                      <p className="weaver-role-meta">
                        Level {role.position} |{" "}
                        {assignedCount} member(s) |{" "}
                        {role.permissions.length} permissions
                      </p>
                    </div>
                  </div>

                  {/* ROLE ACTIONS */}

                  {canManageRoles && !role.isSystem && (
                    <div className="weaver-role-actions">
                      <button
                        type="button"
                        className="weaver-btn"
                        onClick={() => {
                          setSelectedRole(role);
                          setView("edit");
                        }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="weaver-btn weaver-btn-danger"
                        onClick={() =>
                          handleDeleteRole(role)
                        }
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredRoles.length === 0 && (
              <p className="weaver-card-description">
                No matching roles found.
              </p>
            )}
          </div>
        </section>

        {/* ====================================
            MEMBER ROLE ASSIGNMENTS
        ==================================== */}

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Member Role Assignments
          </h2>

          {memberList.length === 0 ? (
            <p className="weaver-card-description">
              No members have been loaded.
            </p>
          ) : (
            <div className="weaver-permission-list">
              {memberList.map((member) => (
                <div
                  key={member.id}
                  className="weaver-role-card"
                >
                  {/* MEMBER INFORMATION */}

                  <div>
                    <h3 className="weaver-role-name">
                      {member.name}
                    </h3>

                    <p className="weaver-member-username">
                      @{member.username}
                    </p>

                    <p className="weaver-role-meta">
                      {member.roleIds
                        .map(
                          (roleId) =>
                            roles.find(
                              (role) =>
                                role.id === roleId
                            )?.name ?? roleId
                        )
                        .join(", ") || "No roles"}
                    </p>
                  </div>

                  {/* MANAGE MEMBER ROLES */}

                  {canAssignRoles && (
                    <button
                      type="button"
                      className="weaver-btn"
                      onClick={() => {
                        setSelectedMember(member);
                        setView("assign");
                      }}
                    >
                      Manage Roles
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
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
      </div>
    </main>
  );
}
