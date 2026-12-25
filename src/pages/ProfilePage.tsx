import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { CompanyProfileForm } from "../components/profile/CompanyProfileForm";
import { JobProfileSection } from "../components/profile/JobProfileSection";
import { PersonalProfileSection } from "../components/profile/PersonalProfileSection";
import { PositionProfileSection } from "../components/profile/PositionProfileSection";
import { ProfileOrgContextSection } from "../components/profile/ProfileOrgContextSection";
import { ProfileOrgPlacementSection } from "../components/profile/ProfileOrgPlacementSection";
import { ProfileSelfResolutionBanner } from "../components/profile/ProfileSelfResolutionBanner";
import {
  ProfileSectionTabs,
  type ProfileSection,
} from "../components/profile/ProfileSectionTabs";
import {
  readProfileTab,
  writeProfileTab,
} from "../components/profile/profileTabStorage";

const profileSectionOrder: ProfileSection[] = [
  "personal",
  "job",
  "position",
  "company",
  "organization",
];

function sectionFromSearchParam(
  value: string | null,
  allowed: ProfileSection[],
): ProfileSection | null {
  if (!value || !allowed.includes(value as ProfileSection)) {
    return null;
  }
  return value as ProfileSection;
}

export function ProfilePage() {
  const { hasAnyRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageCompany = hasAnyRole(["COMPANY_ADMIN"]);
  const availableSections: ProfileSection[] = canManageCompany
    ? profileSectionOrder
    : profileSectionOrder.filter((section) => section !== "company");
  const deepLinkSection = sectionFromSearchParam(
    searchParams.get("section"),
    availableSections,
  );
  const [activeSection, setActiveSection] = useState<ProfileSection>(() => {
    if (deepLinkSection) {
      return deepLinkSection;
    }
    return readProfileTab("profile.section", availableSections, "personal");
  });

  useEffect(() => {
    if (!searchParams.get("section")) {
      return;
    }
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("section");
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);

  const selectedSection = !availableSections.includes(activeSection)
    ? "personal"
    : activeSection;

  const changeSection = (section: ProfileSection) => {
    setActiveSection(section);
    writeProfileTab("profile.section", section);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      

      <ProfileSectionTabs
        activeSection={selectedSection}
        canManageCompany={canManageCompany}
        onChange={changeSection}
      />

      {selectedSection === "personal" ? (
        <section id="personal-profile-panel" role="tabpanel">
          <PersonalProfileSection />
        </section>
      ) : null}
      {selectedSection === "job" ? (
        <section id="job-profile-panel" role="tabpanel">
          <JobProfileSection />
        </section>
      ) : null}
      {selectedSection === "position" ? (
        <section id="position-profile-panel" role="tabpanel">
          <PositionProfileSection />
        </section>
      ) : null}
      {selectedSection === "organization" ? (
        <section
          id="organization-profile-panel"
          role="tabpanel"
          className="space-y-5"
        >
          <ProfileOrgContextSection mode={{ type: "self" }} />
          <ProfileSelfResolutionBanner />
          <ProfileOrgPlacementSection mode={{ type: "self" }} />
        </section>
      ) : null}
      {selectedSection === "company" ? (
        <section id="company-profile-panel" role="tabpanel">
          <CompanyProfileForm />
        </section>
      ) : null}
    </div>
  );
}