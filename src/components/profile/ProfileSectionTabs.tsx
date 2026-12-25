import { Button } from "../ui/Button";
import {
  BriefcaseBusiness,
  Building2,
  Layers,
  Network,
  UserRound,
} from "lucide-react";

export type ProfileSection =
  | "personal"
  | "job"
  | "position"
  | "organization"
  | "company";

type ProfileSectionTabsProps = {
  activeSection: ProfileSection;
  canManageCompany: boolean;
  onChange: (section: ProfileSection) => void;
};

const sections: {
  id: ProfileSection;
  label: string;
  heading: string;
  description: string;
  icon: typeof UserRound;
}[] = [
  {
    id: "personal",
    label: "شخص",
    heading: "پروفایل شخصی",
    description: "",
    icon: UserRound,
  },
  {
    id: "job",
    label: "شغل",
    heading: "پروفایل شغل",
    description: "",
    icon: BriefcaseBusiness,
  },
  {
    id: "position",
    label: "پست",
    heading: "پروفایل پست سازمانی",
    description: "",
    icon: Network,
  },
  {
    id: "company",
    label: "شرکت",
    heading: "پروفایل شرکتی",
    description: "",
    icon: Building2,
  },
  {
    id: "organization",
    label: "جایگاه",
    heading: "جایگاه من در سازمان",
    description: "",
    icon: Layers,
  },
];

export function ProfileSectionTabs({
  activeSection,
  canManageCompany,
  onChange,
}: ProfileSectionTabsProps) {
  const visibleSections = sections.filter((section) => {
    if (section.id === "company") {
      return canManageCompany;
    }
    return true;
  });

  return (
    <div
      className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm"
      role="tablist"
      aria-label="بخش‌های پروفایل"
      dir="rtl"
    >
      {visibleSections.map(({ id, label, icon: Icon }) => (
        <Button
          key={id}
          id={`profile-tab-${id}`}
          type="button"
          role="tab"
          aria-selected={activeSection === id}
          aria-controls={`${id}-profile-panel`}
          onClick={() => onChange(id)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeSection === id
              ? "bg-primary text-white shadow-sm"
              : "text-text-secondary hover:bg-primary-light/50 hover:text-text-primary"
          }`}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </Button>
      ))}
    </div>
  );
}
