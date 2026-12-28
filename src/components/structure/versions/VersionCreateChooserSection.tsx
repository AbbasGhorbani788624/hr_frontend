import { useState } from "react";
import { VersionCreateFromLiveSection } from "./VersionCreateFromLiveSection";
import { VersionCreateFromBlankSection } from "./VersionCreateFromBlankSection";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";

type ChooserTab = "live" | "blank";

export function VersionCreateChooserSection({
  companyId,
  onCreated,
  onCancel,
}: {
  companyId: string;
  onCreated: (version: OrgStructureVersionMeta, options?: { openDraft?: boolean }) => void;
  onCancel: () => void;
}) {
  const [tab, setTab] = useState<ChooserTab>("live");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
            tab === "live" ? "bg-primary text-white" : "bg-background text-text-secondary"
          }`}
          onClick={() => setTab("live")}
        >
          کپی از ساختار عملیاتی
        </button>
        <button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
            tab === "blank" ? "bg-primary text-white" : "bg-background text-text-secondary"
          }`}
          onClick={() => setTab("blank")}
        >
          طراحی از صفر
        </button>
      </div>
      {tab === "live" ? (
        <VersionCreateFromLiveSection
          companyId={companyId}
          onCancel={onCancel}
          onCreated={(version) => onCreated(version, { openDraft: true })}
        />
      ) : (
        <VersionCreateFromBlankSection
          companyId={companyId}
          onCancel={onCancel}
          onCreated={(version) => onCreated(version, { openDraft: true })}
        />
      )}
    </div>
  );
}