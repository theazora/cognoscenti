
import { useEffect, useState } from "react";

import {
  defaultRoles,
  hasPermission,
  type OrganizationRole,
} from "../data/roles";

import {
  defaultProfiles,
  type UserProfile,
} from "../data/profiles";

import RoleManager from "../components/roles/RoleManager";

import "../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type RoleManagementPageProps = {
  currentUser?: UserProfile;
  initialRoles?: OrganizationRole[];
  initialMembers?: UserProfile[];

  onRolesUpdate?: (roles: OrganizationRole[]) => void;
  onMembersUpdate?: (members: UserProfile[]) => void;

  onBack?: () => void;
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function RoleManagementPage({
  currentUser,
  initialRoles = defaultRoles,
  initialMembers = defaultProfiles,
  onRolesUpdate,
  onMembersUpdate,
  onBack,
}: RoleManagementPageProps) {
  // ============================================
  // ORGANIZATION STATE
  // ============================================

  const [roles, setRoles] = useState<OrganizationRole[]>(
    () => [...initialRoles]
  );

  const [members, setMembers] = useState<UserProfile[]>(
    () => [...initialMembers]
  );

  const [successMessage, setSuccessMessage] =
    useState("");

  // ============================================
  // SYNCHRONIZE PARENT DATA
  // ============================================

  useEffect(() => {
    setRoles([...initialRoles]);
  }, [initialRoles]);

  useEffect(() => {
    setMembers([...initialMembers]);
  }, [initialMembers]);

  // ============================================
  // CURRENT USER
  // ============================================

  // Do not assume that the first member
  // is an administrator.

  const activeUser = currentUser;

  // ============================================
  // PERMISSIONS
  // ============================================

  const canManageRoles = Boolean(
    activeUser &&
      hasPermission(
        activeUser.roleIds,
        "manage_roles",
        roles
      )
  );

  const canAssignRoles = Boolean(
    activeUser &&
      hasPermission(
        activeUser.roleIds,
        "assign_roles",
        roles
      )
  );

  const canAccessManagement =
    canManageRoles || canAssignRoles;

  // ============================================
  // ROLE UPDATES
  // ============================================

  function handleRolesChange(
    updatedRoles: OrganizationRole[]
  ) {
    if (!canManageRoles) {
      return;
    }

    setRoles(updatedRoles);

    setSuccessMessage(
      "Role changes updated in this session."
    );

    onRolesUpdate?.(updatedRoles);
  }

  // ============================================
  // MEMBER UPDATES
  // ============================================

  function handleMembersChange(
    updatedMembers: UserProfile[]
  ) {
    if (!canManageRoles && !canAssignRoles) {
      return;
    }

    setMembers(updatedMembers);

    setSuccessMessage(
      "Member role assignments updated in this session."
    );

    onMembersUpdate?.(updatedMembers);
  }

  // ============================================
  // ACCESS DENIED
  // ============================================

  if (!activeUser || !canAccessManagement) {
    return (
      <main className="weaver-profiles">
        <div className="weaver-container">
          <section className="weaver-card">
            <h1 className="weaver-page-title">
              Access Denied
            </h1>

            <p className="weaver-page-description">
              You do not have permission to manage
              organization roles or member assignments.
            </p>

            <p className="weaver-card-description">
              Contact an organization administrator
              if you believe you should have access.
            </p>

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="weaver-btn"
              >
                Back to Organization
              </button>
            )}
          </section>
        </div>
      </main>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div className="weaver-container">
        {/* ====================================
            PAGE HEADER
        ==================================== */}

        <header className="weaver-page-header">
          <div>
            <h1 className="weaver-page-title">
              Role Management
            </h1>

            <p className="weaver-page-description">
              Configure organization roles,
              permissions, hierarchy, and
              member assignments.
            </p>
          </div>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="weaver-btn"
            >
              Back to Organization
            </button>
          )}
        </header>

        {/* ====================================
            CURRENT ACCESS
        ==================================== */}

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Your Administrative Access
          </h2>

          <p className="weaver-card-description">
            Signed in as{" "}
            <strong>{activeUser.name}</strong>
          </p>

          <div className="weaver-access-list">
            <span className="weaver-access-badge">
              Role Management:{" "}
              {canManageRoles ? "Allowed" : "Restricted"}
            </span>

            <span className="weaver-access-badge">
              Role Assignment:{" "}
              {canAssignRoles ? "Allowed" : "Restricted"}
            </span>
          </div>
        </section>

        {/* ====================================
            SESSION UPDATE MESSAGE
        ==================================== */}

        {successMessage && (
          <p
            role="status"
            className="weaver-message weaver-message-success"
          >
            {successMessage}
          </p>
        )}

        {/* ====================================
            ROLE MANAGER
        ==================================== */}

        <RoleManager
          currentUser={activeUser}
          members={members}
          initialRoles={roles}
          onRolesChange={handleRolesChange}
          onMembersChange={handleMembersChange}
        />
      </div>
    </main>
  );
}
