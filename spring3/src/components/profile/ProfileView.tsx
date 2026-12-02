
import { useState } from "react";

import type { UserProfile } from "../../data/profiles";

import {
  getProfileInitials,
  getProfileStatusColor,
} from "../../data/profiles";

import ProfileRoles, {
  getProfileRoles,
} from "./ProfileRoles";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type ProfileViewProps = {
  profile: UserProfile;
  onEdit?: () => void;
  onViewSupervisor?: (name: string) => void;
  onViewMember?: (memberId: string) => void;
  canEdit?: boolean;
};

type ProfileTab =
  | "overview"
  | "organization"
  | "roles";

// ============================================
// MAIN COMPONENT
// ============================================

export default function ProfileView({
  profile,
  onEdit,
  onViewSupervisor,
  canEdit = false,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] =
    useState<ProfileTab>("overview");

  const roles = getProfileRoles(profile.roleIds);

  const initials = getProfileInitials(profile);

  const status = profile.status || "offline";

  const statusColor = getProfileStatusColor(
    profile.status
  );

  // ============================================
  // REUSABLE INFORMATION FIELD
  // ============================================

  function renderDetail(
    label: string,
    value?: string
  ) {
    return (
      <div className="weaver-detail-item">
        <div className="weaver-detail-label">
          {label}
        </div>

        <div className="weaver-detail-value">
          {value || "Not provided"}
        </div>
      </div>
    );
  }

  // ============================================
  // PROFILE HEADER
  // ============================================

  function renderHeader() {
    return (
      <section className="weaver-profile-header">
        {/* Profile Banner */}
        <div
          className="weaver-profile-banner"
          style={{
            backgroundImage: profile.bannerUrl
              ? `url("${profile.bannerUrl}")`
              : undefined,
          }}
        />

        <div className="weaver-profile-header-content">
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "20px",
              flexWrap: "wrap",
            }}
          >
            {/* Avatar */}
            <div
              style={{
                position: "relative",
                flexShrink: 0,
              }}
            >
              <div
                className="weaver-profile-avatar"
                style={{
                  backgroundImage: profile.avatarUrl
                    ? `url("${profile.avatarUrl}")`
                    : undefined,
                }}
              >
                {!profile.avatarUrl && initials}
              </div>

              {/* Online Status - Accessibility Fixed */}
              <span
                role="img"
                aria-label={`Status: ${status}`}
                title={status}
                style={{
                  position: "absolute",
                  bottom: "7px",
                  right: "7px",
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  backgroundColor: statusColor,
                  border: "3px solid #1e293b",
                }}
              />
            </div>

            {/* Member Information */}
            <div
              style={{
                flex: 1,
                minWidth: "200px",
              }}
            >
              <h1 className="weaver-profile-name">
                {profile.name}
              </h1>

              <p className="weaver-profile-username">
                @{profile.username}
              </p>

              <p className="weaver-profile-position">
                {profile.position || "Member"}

                {profile.department &&
                  ` | ${profile.department}`}
              </p>

              <div className="weaver-role-list">
                <ProfileRoles
                  roles={roles}
                  size="medium"
                  showHierarchy
                />
              </div>
            </div>

            {/* Edit Button */}
            {canEdit && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="weaver-btn weaver-btn-primary"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ============================================
  // PROFILE NAVIGATION
  // ============================================

  function renderNavigation() {
    const tabs: ProfileTab[] = [
      "overview",
      "organization",
      "roles",
    ];

    return (
      <nav
        aria-label="Profile sections"
        className="weaver-tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            aria-pressed={activeTab === tab}
            className={`weaver-tab ${
              activeTab === tab ? "active" : ""
            }`}
            style={{
              textTransform: "capitalize",
            }}
          >
            {tab}
          </button>
        ))}
      </nav>
    );
  }

  // ============================================
  // OVERVIEW TAB
  // ============================================

  function renderOverview() {
    return (
      <>
        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            About
          </h2>

          <p className="weaver-card-description">
            {profile.bio ||
              "This member has not added a bio yet."}
          </p>
        </section>

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Professional Information
          </h2>

          <div className="weaver-profile-details">
            {renderDetail(
              "Position",
              profile.position
            )}

            {renderDetail(
              "Department",
              profile.department
            )}

            {renderDetail(
              "Location",
              profile.location
            )}

            {renderDetail(
              "Website",
              profile.website
            )}
          </div>
        </section>

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Skills
          </h2>

          {profile.skills &&
          profile.skills.length > 0 ? (
            <div className="weaver-skills">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="weaver-skill"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="weaver-card-description">
              No skills added yet.
            </p>
          )}
        </section>
      </>
    );
  }

  // ============================================
  // ORGANIZATION TAB
  // ============================================

  function renderOrganization() {
    return (
      <>
        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Organization Information
          </h2>

          <div className="weaver-profile-details">
            {renderDetail(
              "Organization",
              profile.organizationId
            )}

            {renderDetail(
              "Department",
              profile.department
            )}

            {renderDetail(
              "Team",
              profile.teamId
            )}

            {renderDetail(
              "Position",
              profile.position
            )}
          </div>
        </section>

        <section className="weaver-card weaver-section">
          <h2 className="weaver-section-title">
            Chain of Command
          </h2>

          <p className="weaver-card-description">
            View this member's organizational
            reporting structure.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
              marginTop: "24px",
            }}
          >
            {/* Supervisor */}
            {profile.supervisor && (
              <>
                <div
                  className="weaver-card"
                  style={{
                    width: "100%",
                    maxWidth: "320px",
                    textAlign: "center",
                  }}
                >
                  <div className="weaver-detail-label">
                    Reports To
                  </div>

                  {onViewSupervisor ? (
                    <button
                      type="button"
                      onClick={() =>
                        onViewSupervisor(
                          profile.supervisor
                        )
                      }
                      className="weaver-btn"
                    >
                      {profile.supervisor}
                    </button>
                  ) : (
                    <strong className="weaver-detail-value">
                      {profile.supervisor}
                    </strong>
                  )}
                </div>

                <div aria-hidden="true">↓</div>
              </>
            )}

            {/* Current Member */}
            <div
              className="weaver-card"
              style={{
                width: "100%",
                maxWidth: "320px",
                textAlign: "center",
                border: "2px solid var(--weaver-primary)",
              }}
            >
              <div className="weaver-detail-label">
                Current Member
              </div>

              <strong className="weaver-detail-value">
                {profile.name}
              </strong>

              <p className="weaver-card-description">
                {profile.position || "Member"}
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }

  // ============================================
  // ROLES TAB
  // ============================================

  function renderRoles() {
    return (
      <section className="weaver-card weaver-section">
        <h2 className="weaver-section-title">
          Organization Roles
        </h2>

        <p className="weaver-card-description">
          Roles define this member's organizational
          responsibilities and access permissions.
        </p>

        <div
          className="weaver-role-list"
          style={{ marginTop: "18px" }}
        >
          <ProfileRoles
            roles={roles}
            size="large"
            showDescriptions
            showHierarchy
          />
        </div>
      </section>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <main className="weaver-profiles">
      <div
        className="weaver-container"
        style={{ maxWidth: "950px" }}
      >
        {renderHeader()}

        {renderNavigation()}

        {activeTab === "overview" &&
          renderOverview()}

        {activeTab === "organization" &&
          renderOrganization()}

        {activeTab === "roles" &&
          renderRoles()}
      </div>
    </main>
  );
}
