import { Button } from "../ui/Button";
import {
  BriefcaseBusiness,
  Building2,
  ChevronLeft,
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
    id: "organization",
    label: "جایگاه",
    heading: "جایگاه من در سازمان",
    description: "",
    icon: Layers,
  },
  {
    id: "company",
    label: "شرکت",
    heading: "پروفایل شرکتی",
    description: "",
    icon: Building2,
  },
];

const sectionDescriptions: Record<ProfileSection, string> = {
  personal: "اطلاعات شخصی، سوابق و دستاوردها (قابل ویرایش)",
  job: "شغل سازمان — فقط مشاهده",
  position: "پست سازمان — فقط مشاهده",
  organization: "ساختار، مدیران و زیرمجموعه — فقط مشاهده",
  company: "اطلاعات پایه و راهبردهای شرکت",
};

export function ProfileSectionTabs({
  activeSection,
  canManageCompany,
  onChange,
}: ProfileSectionTabsProps) {
  const visibleSections = sections.filter(
    (section) => section.id !== "company" || canManageCompany,
  );
  const selectedSection = sections.find(
    (section) => section.id === activeSection,
  );
  const SelectedIcon = selectedSection?.icon ?? UserRound;

  return (
    <section
      className="grid gap-3 lg:grid-cols-[minmax(15rem,0.9fr)_minmax(0,2fr)] mb-5"
      dir="rtl"
    >
      <aside className="flex min-h-28 items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
          <SelectedIcon className="size-7" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">پروفایل</p>
          <h1 className="mt-1 text-lg font-bold text-text-primary">
            {selectedSection?.heading ?? "پروفایل شخصی"}
          </h1>
          <p className="mt-1 text-sm leading-5 text-text-secondary">
            {sectionDescriptions[activeSection]}
          </p>
        </div>
      </aside>

      <div
        className={`grid gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5`}
        role="tablist"
        aria-label="بخش‌های پروفایل"
      >
        {visibleSections.map(({ id, label, description, icon: Icon }) => (
          <Button
            key={id}
            id={`profile-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeSection === id}
            aria-controls={`${id}-profile-panel`}
            onClick={() => onChange(id)}
            className={`group flex min-h-20 items-center justify-between gap-2 rounded-xl border px-3 py-3 text-right transition-colors sm:px-4 ${
              activeSection === id
                ? "border-primary bg-primary-light/40 shadow-sm"
                : "border-transparent hover:border-primary/30 hover:bg-background"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                className={`size-5 shrink-0 ${
                  activeSection === id ? "text-primary" : "text-text-secondary"
                }`}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-text-primary">
                  {label}
                </span>
                <span className="mt-1 block truncate text-xs text-text-secondary">
                  {description}
                </span>
              </span>
            </span>
            <ChevronLeft
              className={`size-4 shrink-0 transition-colors ${
                activeSection === id
                  ? "text-primary"
                  : "text-text-secondary group-hover:text-primary"
              }`}
              aria-hidden="true"
            />
          </Button>
        ))}
      </div>
    </section>
  );
}
