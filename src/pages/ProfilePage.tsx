import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { CompanyProfileForm } from "../components/profile/CompanyProfileForm";
import { JobProfileSection } from "../components/profile/JobProfileSection";
import { PersonalProfileSection } from "../components/profile/PersonalProfileSection";
import { PositionProfileSection } from "../components/profile/PositionProfileSection";
import { ProfileCompletionDashboard } from "../components/profile/ProfileCompletionDashboard";
import { Button } from "../components/ui/Button";
import {
  ProfileSectionTabs,
  type ProfileSection,
} from "../components/profile/ProfileSectionTabs";
import {
  readProfileTab,
  writeProfileTab,
} from "../components/profile/profileTabStorage";
import { ProfileOrgContextSection } from "../components/profile/ProfileOrgContextSection";
import { ProfileSelfResolutionBanner } from "../components/profile/ProfileSelfResolutionBanner";
import { ProfileOrganizationExpectationsSection } from "../components/profile/ProfileOrganizationExpectationsSection";
import { ProfileOrgPlacementSection } from "../components/profile/ProfileOrgPlacementSection";

const profileSections: ProfileSection[] = [
  "personal",
  "job",
  "position",
  "organization",
  "company",
];
const profileViews = ["overview", "detail"] as const;
type ProfileView = (typeof profileViews)[number];
type ProfileTab = "basic" | "performance" | "competencies";
const profileTabs = ["basic", "performance", "competencies"] as const;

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
  const availableSections = canManageCompany
    ? profileSections
    : profileSections.filter((section) => section !== "company");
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
  const [view, setView] = useState<ProfileView>(() =>
    deepLinkSection
      ? "detail"
      : readProfileTab("profile.view", profileViews, "overview"),
  );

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
  const [activeTabs, setActiveTabs] = useState(() => ({
    personal: readProfileTab(
      "profile.personal.tab",
      profileTabs,
      "basic",
    ),
    job: readProfileTab("profile.job.tab", profileTabs, "basic"),
    position: readProfileTab("profile.position.tab", profileTabs, "basic"),
  }));

  const selectedSection =
    !availableSections.includes(activeSection)
      ? "personal"
      : activeSection;
  const changeSection = (section: ProfileSection) => {
    setActiveSection(section);
    writeProfileTab("profile.section", section);
    setView("detail");
    writeProfileTab("profile.view", "detail");
  };
  const navigateToProfileTab = (
    section: ProfileSection,
    tab: ProfileTab,
  ) => {
    setActiveSection(section);
    writeProfileTab("profile.section", section);
    if (
      section !== "company" &&
      section !== "organization"
    ) {
      setActiveTabs((current) => ({ ...current, [section]: tab }));
      writeProfileTab(`profile.${section}.tab`, tab);
    }
    setView("detail");
    writeProfileTab("profile.view", "detail");
  };
  const changeProfileTab = (
    section: Exclude<ProfileSection, "company" | "organization">,
    tab: ProfileTab,
  ) => {
    setActiveTabs((current) => ({ ...current, [section]: tab }));
    writeProfileTab(`profile.${section}.tab`, tab);
  };
  const showOverview = () => {
    setView("overview");
    writeProfileTab("profile.view", "overview");
  };

  const orgAndExpectations = (
    <>
      <ProfileOrgContextSection mode={{ type: "self" }} />
      <ProfileSelfResolutionBanner />
      <ProfileOrganizationExpectationsSection mode={{ type: "self" }} />
    </>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      {view === "overview" ? (
        <div className="space-y-5">
          {orgAndExpectations}
          <ProfileCompletionDashboard
            canManageCompany={canManageCompany}
            onNavigate={navigateToProfileTab}
          />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">نمای جزئیات</p>
            <h1 className="mt-1 text-lg font-bold text-text-primary">
              تکمیل پروفایل
            </h1>
          </div>
          <Button
            type="button"
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text-primary hover:bg-background"
            onClick={showOverview}
          >
            بازگشت به نمای کلی
          </Button>
        </div>
      )}

      {view === "detail" ? (
        <div className="space-y-4">
          <ProfileSectionTabs
            activeSection={selectedSection}
            canManageCompany={canManageCompany}
            onChange={changeSection}
          />

          {selectedSection === "company" ? (
            <section id="company-profile-panel" role="tabpanel">
              <CompanyProfileForm />
            </section>
          ) : null}
          {selectedSection === "personal" ? (
            <section id="personal-profile-panel" role="tabpanel">
              <PersonalProfileSection
                activeTab={activeTabs.personal}
                onTabChange={(tab) => changeProfileTab("personal", tab)}
              />
            </section>
          ) : null}
          {selectedSection === "job" ? (
            <section id="job-profile-panel" role="tabpanel">
              <JobProfileSection
                activeTab={activeTabs.job}
                onTabChange={(tab) => changeProfileTab("job", tab)}
              />
            </section>
          ) : null}
          {selectedSection === "position" ? (
            <section id="position-profile-panel" role="tabpanel">
              <PositionProfileSection
                activeTab={activeTabs.position}
                onTabChange={(tab) => changeProfileTab("position", tab)}
              />
            </section>
          ) : null}
          {selectedSection === "organization" ? (
            <section id="organization-profile-panel" role="tabpanel">
              <ProfileOrgPlacementSection mode={{ type: "self" }} />
              <div className="mt-5">
                <ProfileOrganizationExpectationsSection mode={{ type: "self" }} />
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
