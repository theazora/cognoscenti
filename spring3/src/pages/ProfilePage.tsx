
import { useEffect, useState } from "react";

import {
  defaultProfiles,
  getProfileById,
  getSupervisorProfile,
  type UserProfile,
} from "../data/profiles";

import {
  defaultRoles,
  hasPermission,
  type OrganizationRole,
} from "../data/roles";

import ProfileView from "../components/profile/ProfileView";
import ProfileEdit from "../components/profile/ProfileEdit";

import "../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type ProfilePageProps = {
  profileId?: string;
  currentUser?: UserProfile;
  profiles?: UserProfile[];
  availableRoles?: OrganizationRole[];

  onProfileUpdate?: (profile: UserProfile) => void;
  onBack?: () => void;
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function ProfilePage({
  profileId,
  currentUser,
  profiles = defaultProfiles,
  availableRoles = defaultRoles,
  onProfileUpdate,
  onBack,
}: ProfilePageProps) {
  // ============================================
  // PROFILE STATE
  // ============================================

  const initialProfile = profileId
    ? getProfileById(profileId, profiles)
    : currentUser
      ? getProfileById(currentUser.id, profiles) ??
        currentUser
      : profiles[0];

  const [profile, setProfile] = useState<
    UserProfile | undefined
  >(initialProfile);

  const [isEditing, setIsEditing] = useState(false);

  const [successMessage, setSuccessMessage] =
    useState("");

  // ============================================
  // UPDATE SELECTED PROFILE
  // ============================================

  useEffect(() => {
    const nextProfile = profileId
      ? getProfileById(profileId, profiles)
      : currentUser
        ? getProfileById(currentUser.id, profiles) ??
          currentUser
        : profiles[0];

    setProfile(nextProfile);
    setIsEditing(false);
    setSuccessMessage("");
  }, [profileId, currentUser, profiles]);

  // ============================================
  // PERMISSION CHECKS
  // ============================================

  const isOwnProfile =
    Boolean(profile && currentUser) &&
    profile?.id === currentUser?.id;

  const canEditOwnProfile =
    isOwnProfile &&
    Boolean(
      currentUser &&
        hasPermission(
          currentUser.roleIds,
          "edit_own_profile",
          availableRoles
        )
    );

  const canEditOtherProfiles =
    !isOwnProfile &&
    Boolean(
      currentUser &&
        hasPermission(
          currentUser.roleIds,
          "edit_member_profiles",
          availableRoles
        )
    );

  const canEdit =
    canEditOwnProfile || canEditOtherProfiles;

  // Role assignment is managed separately
  // through RoleAssignment.tsx.
  //
  // Backend authorization is still required
  // before profile changes are persisted.

  // ============================================
  // SAVE PROFILE
  // ============================================

  function handleSave(updatedProfile: UserProfile) {
    if (!profile || !canEdit) {
      return;
    }

    // Preserve the profile's identity.
    // Role changes are handled separately.

    const savedProfile: UserProfile = {
      ...profile,
      ...updatedProfile,
      id: profile.id,
      roleIds: [...profile.roleIds],
      updatedAt: new Date().toISOString(),
    };

    setProfile(savedProfile);
    setIsEditing(false);

    setSuccessMessage(
      "Profile updated in this session."
    );

    onProfileUpdate?.(savedProfile);
  }

  // ============================================
  // SUPERVISOR NAVIGATION
  // ============================================

  function handleViewSupervisor(name: string) {
    if (!profile) return;

    const supervisor = getSupervisorProfile(
      profile,
      profiles
    );

    if (
      supervisor &&
      supervisor.name.toLowerCase() ===
        name.toLowerCase()
    ) {
      setProfile(supervisor);
      setIsEditing(false);
      setSuccessMessage("");
    }
  }

  // ============================================
  // PROFILE NOT FOUND
  // ============================================

  if (!profile) {
    return (
      <main className="weaver-profiles">
        <div
          className="weaver-container"
          style={{ maxWidth: "1100px" }}
        >
          <section className="weaver-empty-state">
            <h1 className="weaver-page-title">
              Profile Not Found
            </h1>

            <p className="weaver-page-description">
              The requested member profile could not
              be found.
            </p>

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="weaver-btn"
              >
                Back to Directory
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
      <div
        className="weaver-container"
        style={{ maxWidth: "1100px" }}
      >
        {/* ====================================
            PAGE NAVIGATION
        ==================================== */}

        <div className="weaver-profile-navigation">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="weaver-btn"
            >
              ← Back to Directory
            </button>
          )}

          <span className="weaver-profile-navigation-label">
            Weaver Member Profile
          </span>
        </div>

        {/* ====================================
            SUCCESS MESSAGE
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
            PROFILE EDIT MODE
        ==================================== */}

        {isEditing && canEdit ? (
          <ProfileEdit
            profile={profile}
            canAssignRoles={false}
            onSave={handleSave}
            onCancel={() => {
              setIsEditing(false);
            }}
          />
        ) : (
          /* ====================================
             PROFILE VIEW MODE
          ==================================== */

          <ProfileView
            profile={profile}
            canEdit={canEdit}
            onEdit={() => {
              if (canEdit) {
                setIsEditing(true);
                setSuccessMessage("");
              }
            }}
            onViewSupervisor={handleViewSupervisor}
          />
        )}
      </div>
    </main>
  );
}
