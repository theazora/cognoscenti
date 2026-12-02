
import type { CSSProperties } from "react";

import {
  defaultRoles,
  type OrganizationRole,
} from "../../data/roles";

import "../../styles/profiles.css";

// ============================================
// TYPES
// ============================================

export type ProfileRole = {
  id: string;
  name: string;
  color: string;
  description?: string;
  position?: number;
};

type ProfileRolesProps = {
  roles: ProfileRole[];
  size?: "small" | "medium" | "large";
  showDescriptions?: boolean;
  showHierarchy?: boolean;
  showEmptyMessage?: boolean;
};

// ============================================
// ROLE CONVERSION
// ============================================

// Converts assigned role IDs or names into
// displayable role badges.

export function getProfileRoles(
  roleIds: string[],
  availableRoles: OrganizationRole[] = defaultRoles
): ProfileRole[] {
  return roleIds.map((roleId) => {
    const matchingRole = availableRoles.find(
      (role) =>
        role.id === roleId ||
        role.name.toLowerCase() === roleId.toLowerCase()
    );

    if (matchingRole) {
      return {
        id: matchingRole.id,
        name: matchingRole.name,
        color: matchingRole.color,
        description: matchingRole.description,
        position: matchingRole.position,
      };
    }

    return {
      id: roleId.toLowerCase().replace(/\s+/g, "-"),
      name: roleId,
      color: "#64748b",
      description: "Custom organization role",
      position: 0,
    };
  });
}

// ============================================
// ROLE SORTING
// ============================================

// Higher organizational roles appear first.

export function sortProfileRoles(
  roles: ProfileRole[]
): ProfileRole[] {
  return [...roles].sort(
    (a, b) => (b.position ?? 0) - (a.position ?? 0)
  );
}

// ============================================
// ROLE BADGE COMPONENT
// ============================================

export default function ProfileRoles({
  roles,
  size = "medium",
  showDescriptions = false,
  showHierarchy = true,
  showEmptyMessage = true,
}: ProfileRolesProps) {
  const displayedRoles = showHierarchy
    ? sortProfileRoles(roles)
    : roles;

  // Only dynamic role colors remain inline.
  // All shared sizing and layout use CSS classes.

  // ============================================
  // EMPTY STATE
  // ============================================

  if (displayedRoles.length === 0) {
    if (!showEmptyMessage) {
      return null;
    }

    return (
      <p className="weaver-card-description">
        No roles assigned.
      </p>
    );
  }

  // ============================================
  // ROLE DISPLAY
  // ============================================

  return (
    <div
      className="weaver-role-list"
      role="group"
      aria-label="Member roles"
    >
      {displayedRoles.map((role) => {
        const badgeStyle: CSSProperties = {
          borderColor: role.color,
        };

        const dotStyle: CSSProperties = {
          backgroundColor: role.color,
        };

        return (
          <span
            key={role.id}
            title={role.description || role.name}
            className={`weaver-role-badge weaver-role-badge-${size}`}
            style={badgeStyle}
          >
            {/* Colored role indicator */}
            <span
              className="weaver-role-dot"
              style={dotStyle}
              aria-hidden="true"
            />

            {/* Role name */}
            <span>{role.name}</span>

            {/* Optional description */}
            {showDescriptions && role.description && (
              <span className="weaver-role-description">
                ({role.description})
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
