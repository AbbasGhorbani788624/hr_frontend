import { useState } from "react";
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

const profileSections: ProfileSection[] = [
  "personal",
  "job",
  "position",
  "company",
];
const profileViews = ["overview", "detail"] as const;
type ProfileView = (typeof profileViews)[number];
type ProfileTab = "basic" | "performance" | "competencies";
const profileTabs = ["basic", "performance", "competencies"] as const;

export function ProfilePage() {
  const { hasAnyRole } = useAuth();
  const canManageCompany = hasAnyRole(["COMPANY_ADMIN"]);
  const availableSections = canManageCompany
    ? profileSections
    : profileSections.filter((section) => section !== "company");
  const [activeSection, setActiveSection] = useState<ProfileSection>(() =>
    readProfileTab("profile.section", availableSections, "personal"),
  );
  const [view, setView] = useState<ProfileView>(() =>
    readProfileTab("profile.view", profileViews, "overview"),
  );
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
    if (section !== "company") {
      setActiveTabs((current) => ({ ...current, [section]: tab }));
      writeProfileTab(`profile.${section}.tab`, tab);
    }
    setView("detail");
    writeProfileTab("profile.view", "detail");
  };
  const changeProfileTab = (
    section: Exclude<ProfileSection, "company">,
    tab: ProfileTab,
  ) => {
    setActiveTabs((current) => ({ ...current, [section]: tab }));
    writeProfileTab(`profile.${section}.tab`, tab);
  };
  const showOverview = () => {
    setView("overview");
    writeProfileTab("profile.view", "overview");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      {view === "overview" ? (
        <ProfileCompletionDashboard
          canManageCompany={canManageCompany}
          onNavigate={navigateToProfileTab}
        />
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
        <div>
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
        </div>
      ) : null}
    </div>
  );
}
