import { useMemo, useState, type ReactNode } from "react";
import type {
  OrgStructureVersionContent,
  OrgStructureVersionMeta,
  PositionSnapshotFacet,
} from "../../../lib/orgStructureVersionTypes";
import {
  orgStructureVersionSourceLabel,
  orgStructureVersionStatusLabel,
  versionStatusClass,
} from "../../../lib/orgStructureVersionLabels";
import { mapVersionContentToFlowInput } from "../../../lib/mapVersionContentToFlow";
import {
  buildCompanyStructureFlow,
  buildDepartmentTreeFlow,
} from "../buildCompanyStructureFlow";
import { OrgPlacementFlowCanvas } from "../../profile/org-placement/OrgPlacementFlowCanvas";
import { Button } from "../../ui/Button";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { formatPersianDate } from "../../../utils/persianDate";

export function VersionSnapshotReadOnlyView({
  version,
  content,
  companyName,
  baseVersionLabel,
  onBack,
}: {
  version: OrgStructureVersionMeta;
  content: OrgStructureVersionContent;
  companyName: string;
  baseVersionLabel?: string | null;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<"map" | "units" | "details">("units");

  const flowInput = useMemo(() => mapVersionContentToFlowInput(content), [content]);

  const flow = useMemo(
    () =>
      buildCompanyStructureFlow({
        companyName,
        departments: flowInput.departments,
        positions: flowInput.positions,
        positionRelations: flowInput.positionRelations,
        jobs: flowInput.jobs,
        positionJobLinks: flowInput.positionJobLinks,
        employees: [],
      }),
    [companyName, flowInput],
  );

  const departmentFlow = useMemo(
    () => buildDepartmentTreeFlow(flow.nodes, flow.edges),
    [flow],
  );

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-text-primary"
        role="status"
      >
        <strong>فقط مشاهده — نسخه تاریخی</strong>
        <p className="mt-1 text-xs text-text-secondary">
          نسخه {toFarsiNumber(String(version.versionNumber))} «{version.title}» — داده از
          Snapshot {formatPersianDate(content.captureAsOfDate)}؛ قابل ویرایش نیست.
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span
            className={`text-xs font-semibold ${versionStatusClass(version.status)}`}
          >
            {orgStructureVersionStatusLabel[version.status] ?? version.status}
          </span>
          <span className="text-text-secondary">
            منبع: {orgStructureVersionSourceLabel[version.source] ?? version.source}
          </span>
          {version.validFrom ? (
            <span className="text-text-secondary">
              اثر: {formatPersianDate(version.validFrom)}
            </span>
          ) : null}
          {baseVersionLabel ? (
            <span className="text-text-secondary">مبنا: {baseVersionLabel}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={onBack}
          className=" text-sm"
        >
          بازگشت به فهرست
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-sm ${tab === "units" ? "bg-primary text-white" : "border border-border"}`}
          onClick={() => setTab("units")}
        >
          درخت واحدها
        </Button>
        <Button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-sm ${tab === "map" ? "bg-primary text-white" : "border border-border"}`}
          onClick={() => setTab("map")}
        >
          نقشه ساختاری (بدون اشخاص)
        </Button>
        <Button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-sm ${tab === "details" ? "bg-primary text-white" : "border border-border"}`}
          onClick={() => setTab("details")}
        >
          جداول تفصیلی
        </Button>
      </div>

      {tab === "units" ? (
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary">درخت واحدها</h3>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              واحدهای ریشه و زیرواحدها در نقشهٔ سلسله‌مراتبی (همان الگوی نمای ساختار شرکت).
            </p>
            <p className="mt-1 text-[11px] text-text-secondary">
              برای حرکت در نقشه بکشید؛ از کنترل‌های بزرگ‌نمایی برای دیدن شاخه‌ها استفاده کنید.
            </p>
          </div>
          <OrgPlacementFlowCanvas
            nodes={departmentFlow.nodes}
            edges={departmentFlow.edges}
            minHeight={420}
            emptyMessage="واحدی برای نمایش در درخت وجود ندارد."
          />
        </section>
      ) : null}

      {tab === "map" ? (
        <section className="rounded-2xl border border-border bg-surface p-4">
          <OrgPlacementFlowCanvas
            nodes={flow.nodes}
            edges={flow.edges}
            minHeight={420}
          />
        </section>
      ) : null}

      {tab === "details" ? <DetailTables content={content} /> : null}
    </div>
  );
}

function asFacetArray(value: unknown): PositionSnapshotFacet[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value as PositionSnapshotFacet[];
}

function DetailTables({ content }: { content: OrgStructureVersionContent }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DetailCard title="رده‌های سازمانی" count={content.orgLevels.length}>
        <ul className="space-y-1 text-xs">
          {content.orgLevels.map((row) => (
            <li key={row.entityId}>
              {row.name} ({row.code})
            </li>
          ))}
        </ul>
      </DetailCard>
      <DetailCard title="واحدها" count={content.departments.length}>
        <ul className="space-y-1 text-xs">
          {content.departments.map((d) => (
            <li key={d.entityId}>
              {d.name}
              {d.orgLevelName ? ` — ${d.orgLevelName}` : ""}
            </li>
          ))}
        </ul>
      </DetailCard>
      <DetailCard title="پست‌ها" count={content.positions.length}>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-right text-text-secondary">
              <th className="pb-2">عنوان</th>
              <th className="pb-2">واحد</th>
              <th className="pb-2">ظرفیت</th>
            </tr>
          </thead>
          <tbody>
            {content.positions.map((p) => (
              <tr key={p.entityId} className="border-t border-border">
                <td className="py-1.5">{p.title}</td>
                <td className="py-1.5">{p.departmentName ?? "—"}</td>
                <td className="py-1.5">{toFarsiNumber(String(p.capacity))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DetailCard>
      <DetailCard title="مشاغل" count={content.jobs.length}>
        <ul className="space-y-1 text-xs">
          {content.jobs.map((j) => (
            <li key={j.entityId}>
              {j.title}
              {j.jobFamilyName ? ` — ${j.jobFamilyName}` : ""}
            </li>
          ))}
        </ul>
      </DetailCard>
      <DetailCard title="روابط مدیریتی" count={content.positionRelations.length}>
        <ul className="space-y-1 text-xs">
          {content.positionRelations.map((r) => (
            <li key={r.entityId}>
              {r.parentPositionTitle} ← {r.childPositionTitle}
            </li>
          ))}
        </ul>
      </DetailCard>
      <DetailCard title="ارتباط پست و شغل" count={content.positionJobLinks.length}>
        <ul className="space-y-1 text-xs">
          {content.positionJobLinks.map((l, i) => (
            <li key={i}>
              {l.positionTitle} ↔ {l.jobTitle}
            </li>
          ))}
        </ul>
      </DetailCard>
      <DetailCard title="مسئولیت‌ها، اختیارات و شرایط پست‌ها" count={content.positions.length}>
        <div className="space-y-3 text-xs">
          {content.positions.map((p) => {
            const resp = asFacetArray(p.responsibilities);
            const auth = asFacetArray(p.authorities);
            const cond = asFacetArray(p.conditions);
            if (resp.length === 0 && auth.length === 0 && cond.length === 0) {
              return null;
            }
            return (
              <div key={p.entityId} className="border-t border-border pt-2 first:border-0 first:pt-0">
                <p className="font-semibold text-text-primary">{p.title}</p>
                {resp.length > 0 ? (
                  <p className="mt-1 text-text-secondary">
                    مسئولیت: {resp.map((r) => r.title).filter(Boolean).join("؛ ")}
                  </p>
                ) : null}
                {auth.length > 0 ? (
                  <p className="mt-1 text-text-secondary">
                    اختیار: {auth.map((r) => r.title).filter(Boolean).join("؛ ")}
                  </p>
                ) : null}
                {cond.length > 0 ? (
                  <p className="mt-1 text-text-secondary">
                    شرط: {cond.map((r) => r.title).filter(Boolean).join("؛ ")}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </DetailCard>
    </div>
  );
}

function DetailCard({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <h4 className="text-sm font-bold text-text-primary">
        {title}{" "}
        <span className="font-normal text-text-secondary">
          ({toFarsiNumber(String(count))})
        </span>
      </h4>
      <div className="mt-2 max-h-64 overflow-auto">{children}</div>
    </div>
  );
}