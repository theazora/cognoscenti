
import { useMemo, useState } from "react";

import {
  defaultProfiles,
  getProfileInitials,
  getProfileStatusColor,
  searchProfiles,
  type UserProfile,
  type UserStatus,
} from "../data/profiles";

import {
  defaultRoles,
  type OrganizationRole,
} from "../data/roles";

import ProfileRoles, {
  getProfileRoles,
} from "../components/profile/ProfileRoles";

import "../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type ProfileDirectoryPageProps = {
  profiles?: UserProfile[];
  availableRoles?: OrganizationRole[];
  onViewProfile?: (profile: UserProfile) => void;
};

type StatusFilter = "all" | UserStatus;
type ViewMode = "grid" | "list";

// ============================================
// MAIN COMPONENT
// ============================================

export default function ProfileDirectoryPage({
  profiles = defaultProfiles,
  availableRoles = defaultRoles,
  onViewProfile,
}: ProfileDirectoryPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // ============================================
  // FILTER OPTIONS
  // ============================================

  const departments = useMemo(
    () =>
      [...new Set(profiles.map((p) => p.department))]
        .filter((department): department is string =>
          Boolean(department)
        )
        .sort(),
    [profiles]
  );

  const teams = useMemo(
    () =>
      [...new Set(profiles.map((p) => p.teamId))]
        .filter((team): team is string => Boolean(team))
        .sort(),
    [profiles]
  );

  // ============================================
  // FILTERED MEMBERS
  // ============================================

  const filteredProfiles = useMemo(() => {
    return searchProfiles(searchQuery, profiles)
      .filter(
        (profile) =>
          departmentFilter === "all" ||
          profile.department === departmentFilter
      )
      .filter(
        (profile) =>
          teamFilter === "all" ||
          profile.teamId === teamFilter
      )
      .filter(
        (profile) =>
          roleFilter === "all" ||
          profile.roleIds.includes(roleFilter)
      )
      .filter(
        (profile) =>
          statusFilter === "all" ||
          (profile.status ?? "offline") === statusFilter
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [
    profiles,
    searchQuery,
    departmentFilter,
    teamFilter,
    roleFilter,
    statusFilter,
  ]);

  // ============================================
  // RESET FILTERS
  // ============================================

  function resetFilters() {
    setSearchQuery("");
    setDepartmentFilter("all");
    setTeamFilter("all");
    setRoleFilter("all");
    setStatusFilter("all");
  }

  // ============================================
  // MEMBER CARD
  // ============================================

  function renderMember(profile: UserProfile) {
    const roles = getProfileRoles(
      profile.roleIds,
      availableRoles
    );

    const initials = getProfileInitials(profile);
    const status = profile.status ?? "offline";
    const statusColor = getProfileStatusColor(status);

    return (
      <article
        key={profile.id}
        className="weaver-member-card"
      >
        {/* MEMBER AVATAR */}

        <div className="weaver-member-avatar-wrapper">
          <div
            className="weaver-member-avatar"
            style={{
              backgroundImage: profile.avatarUrl
                ? `url("${profile.avatarUrl}")`
                : undefined,
            }}
          >
            {!profile.avatarUrl && initials}
          </div>

          <span
            className="weaver-member-status-dot"
            role="img"
            aria-label={`Status: ${status}`}
            title={status}
            style={{
              backgroundColor: statusColor,
            }}
          />
        </div>

        {/* MEMBER INFORMATION */}

        <div className="weaver-member-info">
          <h2 className="weaver-member-name">
            {profile.name}
          </h2>

          <p className="weaver-member-username">
            @{profile.username}
          </p>

          <p className="weaver-member-position">
            {profile.position || "Member"}
          </p>

          <p className="weaver-member-department">
            {profile.department || "No department"}

            {profile.teamId
              ? ` | ${profile.teamId}`
              : ""}
          </p>

          <ProfileRoles
            roles={roles}
            size="small"
            showHierarchy
            showEmptyMessage={false}
          />
        </div>

        {/* VIEW PROFILE */}

        {onViewProfile && (
          <button
            type="button"
            className="weaver-btn weaver-member-view-button"
            onClick={() => onViewProfile(profile)}
          >
            View Profile
          </button>
        )}
      </article>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div className="weaver-container">
        {/* PAGE HEADER */}

        <header className="weaver-page-header">
          <div>
            <h1 className="weaver-page-title">
              Member Directory
            </h1>

            <p className="weaver-page-description">
              Find organization members, explore
              professional profiles, and view
              organizational roles.
            </p>
          </div>
        </header>

        {/* ====================================
            SEARCH AND FILTERS
        ==================================== */}

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Search Members
          </h2>

          <div className="weaver-form-group">
            <label
              htmlFor="directory-search"
              className="weaver-label"
            >
              Search by name, username, position,
              department, or skill
            </label>

            <input
              id="directory-search"
              type="search"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search organization members..."
              className="weaver-input"
            />
          </div>

          {/* FILTER OPTIONS */}

          <div
            className="weaver-directory-filters"
            style={{ marginTop: "20px" }}
          >
            {/* DEPARTMENT */}

            <div className="weaver-form-group">
              <label
                htmlFor="directory-department"
                className="weaver-label"
              >
                Department
              </label>

              <select
                id="directory-department"
                value={departmentFilter}
                onChange={(event) =>
                  setDepartmentFilter(event.target.value)
                }
                className="weaver-select"
              >
                <option value="all">
                  All Departments
                </option>

                {departments.map((department) => (
                  <option
                    key={department}
                    value={department}
                  >
                    {department}
                  </option>
                ))}
              </select>
            </div>

            {/* TEAM */}

            <div className="weaver-form-group">
              <label
                htmlFor="directory-team"
                className="weaver-label"
              >
                Team
              </label>

              <select
                id="directory-team"
                value={teamFilter}
                onChange={(event) =>
                  setTeamFilter(event.target.value)
                }
                className="weaver-select"
              >
                <option value="all">
                  All Teams
                </option>

                {teams.map((team) => (
                  <option
                    key={team}
                    value={team}
                  >
                    {team}
                  </option>
                ))}
              </select>
            </div>

            {/* ROLE */}

            <div className="weaver-form-group">
              <label
                htmlFor="directory-role"
                className="weaver-label"
              >
                Role
              </label>

              <select
                id="directory-role"
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value)
                }
                className="weaver-select"
              >
                <option value="all">
                  All Roles
                </option>

                {availableRoles.map((role) => (
                  <option
                    key={role.id}
                    value={role.id}
                  >
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            {/* STATUS */}

            <div className="weaver-form-group">
              <label
                htmlFor="directory-status"
                className="weaver-label"
              >
                Status
              </label>

              <select
                id="directory-status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as StatusFilter
                  )
                }
                className="weaver-select"
              >
                <option value="all">
                  All Statuses
                </option>

                <option value="online">Online</option>
                <option value="away">Away</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>

          {/* CLEAR FILTERS */}

          <div className="weaver-form-actions">
            <button
              type="button"
              className="weaver-btn"
              onClick={resetFilters}
            >
              Clear Filters
            </button>
          </div>
        </section>

        {/* ====================================
            DIRECTORY TOOLBAR
        ==================================== */}

        <div className="weaver-directory-toolbar">
          <p className="weaver-card-description">
            <strong>{filteredProfiles.length}</strong>{" "}
            of {profiles.length} members
          </p>

          <div className="weaver-directory-view-actions">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`weaver-btn ${
                viewMode === "grid"
                  ? "weaver-btn-primary"
                  : ""
              }`}
            >
              Grid
            </button>

            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`weaver-btn ${
                viewMode === "list"
                  ? "weaver-btn-primary"
                  : ""
              }`}
            >
              List
            </button>
          </div>
        </div>

        {/* ====================================
            MEMBER DIRECTORY
        ==================================== */}

        {filteredProfiles.length > 0 ? (
          <section
            aria-label="Organization members"
            className={
              viewMode === "grid"
                ? "weaver-directory-grid"
                : "weaver-directory-list"
            }
          >
            {filteredProfiles.map(renderMember)}
          </section>
        ) : (
          <section className="weaver-empty-state">
            <h2 className="weaver-section-title">
              No Members Found
            </h2>

            <p>
              Try changing your search or filters.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="weaver-btn"
            >
              Clear Filters
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
