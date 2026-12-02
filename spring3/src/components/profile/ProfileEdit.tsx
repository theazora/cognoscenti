
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import type { UserProfile } from "../../data/profiles";
import { defaultRoles } from "../../data/roles";

import "../../styles/profiles.css";

// ============================================
// COMPONENT PROPERTIES
// ============================================

type ProfileEditProps = {
  profile: UserProfile;
  onSave: (updatedProfile: UserProfile) => void;
  onCancel?: () => void;
  canAssignRoles?: boolean;
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function ProfileEdit({
  profile,
  onSave,
  onCancel,
  canAssignRoles = false,
}: ProfileEditProps) {
  const [formData, setFormData] = useState<UserProfile>({
    ...profile,
    roleIds: [...profile.roleIds],
    skills: [...(profile.skills ?? [])],
  });

  const [skillsInput, setSkillsInput] = useState(
    profile.skills?.join(", ") ?? ""
  );

  const [savedMessage, setSavedMessage] = useState("");

  // ============================================
  // FIELD UPDATES
  // ============================================

  function updateField(
    field: keyof UserProfile,
    value: string
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSavedMessage("");
  }

  function handleInputChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const field = event.target.name as keyof UserProfile;
    updateField(field, event.target.value);
  }

  // ============================================
  // ROLE SELECTION
  // ============================================

  function toggleRole(roleId: string) {
    if (!canAssignRoles) return;

    setFormData((previous) => {
      const alreadyAssigned = previous.roleIds.includes(roleId);

      return {
        ...previous,
        roleIds: alreadyAssigned
          ? previous.roleIds.filter((id) => id !== roleId)
          : [...previous.roleIds, roleId],
      };
    });

    setSavedMessage("");
  }

  // ============================================
  // SAVE PROFILE
  // ============================================

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const updatedProfile: UserProfile = {
      ...formData,
      roleIds: canAssignRoles
        ? formData.roleIds
        : profile.roleIds,
      skills: skillsInput
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    };

    onSave(updatedProfile);
    setSavedMessage("Profile submitted successfully.");
  }

  // ============================================
  // REUSABLE TEXT FIELD
  // ============================================

  function renderField(
    label: string,
    name: keyof UserProfile,
    placeholder: string,
    required = false
  ) {
    return (
      <div className="weaver-form-group">
        <label
          htmlFor={`profile-${name}`}
          className="weaver-label"
        >
          {label}
        </label>

        <input
          id={`profile-${name}`}
          name={name}
          type="text"
          value={String(formData[name] ?? "")}
          onChange={handleInputChange}
          placeholder={placeholder}
          required={required}
          className="weaver-input"
        />
      </div>
    );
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
          onSubmit={handleSubmit}
          className="weaver-form"
        >
          <header className="weaver-page-header">
            <div>
              <h1 className="weaver-page-title">
                Edit Profile
              </h1>

              <p className="weaver-page-description">
                Update your personal information,
                professional details, and organization profile.
              </p>
            </div>
          </header>

          {/* ====================================
              PERSONAL INFORMATION
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Personal Information
            </h2>

            <div className="weaver-form">
              {renderField(
                "Display Name",
                "name",
                "Enter your full name",
                true
              )}

              {renderField(
                "Username",
                "username",
                "Choose a username",
                true
              )}

              <div className="weaver-form-group">
                <label
                  htmlFor="profile-email"
                  className="weaver-label"
                >
                  Email Address
                </label>

                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  value={formData.email ?? ""}
                  onChange={handleInputChange}
                  placeholder="name@example.com"
                  className="weaver-input"
                />
              </div>

              <div className="weaver-form-group">
                <label
                  htmlFor="profile-bio"
                  className="weaver-label"
                >
                  About Me
                </label>

                <textarea
                  id="profile-bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  placeholder="Tell others about yourself..."
                  rows={5}
                  className="weaver-textarea"
                />
              </div>
            </div>
          </section>

          {/* ====================================
              PROFESSIONAL INFORMATION
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Professional Information
            </h2>

            <div className="weaver-form">
              {renderField(
                "Position / Job Title",
                "position",
                "Example: Development Lead"
              )}

              {renderField(
                "Department",
                "department",
                "Example: Development"
              )}

              <div className="weaver-form-group">
                <label
                  htmlFor="profile-skills"
                  className="weaver-label"
                >
                  Skills
                </label>

                <input
                  id="profile-skills"
                  type="text"
                  value={skillsInput}
                  onChange={(event) => {
                    setSkillsInput(event.target.value);
                    setSavedMessage("");
                  }}
                  placeholder="React, TypeScript, Design"
                  className="weaver-input"
                />

                <small className="weaver-card-description">
                  Separate skills with commas.
                </small>
              </div>

              {renderField(
                "Location",
                "location",
                "Example: Washington, DC"
              )}

              {renderField(
                "Website",
                "website",
                "https://example.com"
              )}
            </div>
          </section>

          {/* ====================================
              ORGANIZATION INFORMATION
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Organization Information
            </h2>

            <div className="weaver-form">
              {renderField(
                "Supervisor / Reports To",
                "supervisor",
                "Example: Project Manager"
              )}

              {renderField(
                "Team ID",
                "teamId",
                "Example: development"
              )}

              <p className="weaver-card-description">
                These fields describe your place within
                the organization's chain of command.
              </p>
            </div>
          </section>

          {/* ====================================
              PROFILE CUSTOMIZATION
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Profile Customization
            </h2>

            <div className="weaver-form">
              {renderField(
                "Avatar Image URL",
                "avatarUrl",
                "https://example.com/avatar.png"
              )}

              {renderField(
                "Banner Image URL",
                "bannerUrl",
                "https://example.com/banner.png"
              )}
            </div>
          </section>

          {/* ====================================
              ROLE ASSIGNMENT
          ==================================== */}

          <section className="weaver-card">
            <h2 className="weaver-section-title">
              Organization Roles
            </h2>

            <p className="weaver-card-description">
              Members may have multiple roles.
              Role assignments determine organizational
              responsibilities and permissions.
            </p>

            {!canAssignRoles && (
              <p className="weaver-card-description">
                Role assignments can only be changed by
                authorized organization managers.
              </p>
            )}

            <div className="weaver-permission-list">
              {defaultRoles.map((role) => (
                <label
                  key={role.id}
                  className="weaver-permission-item"
                >
                  <input
                    type="checkbox"
                    className="weaver-checkbox"
                    checked={formData.roleIds.includes(
                      role.id
                    )}
                    onChange={() => toggleRole(role.id)}
                    disabled={!canAssignRoles}
                  />

                  <span
                    className="weaver-role-dot"
                    style={{
                      backgroundColor: role.color,
                    }}
                    aria-hidden="true"
                  />

                  <span>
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
                </label>
              ))}
            </div>
          </section>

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
              className="weaver-btn weaver-btn-primary"
            >
              Save Profile
            </button>
          </div>

          {savedMessage && (
            <p
              role="status"
              className="weaver-message weaver-message-success"
            >
              {savedMessage}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
