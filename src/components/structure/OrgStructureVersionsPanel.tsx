import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import type {
  OrgStructureVersionContent,
  OrgStructureVersionListResponse,
  OrgStructureVersionMeta,
} from "../../lib/orgStructureVersionTypes";
import {
  orgStructureVersionStatusLabel,
  versionStatusClass,
} from "../../lib/orgStructureVersionLabels";
import { formatPersianDate } from "../../utils/persianDate";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { SearchableListSelect } from "../ui/SearchableListSelect";
import { VersionSnapshotReadOnlyView } from "./versions/VersionSnapshotReadOnlyView";
import { VersionDiffDisplay, type VersionCompareResult } from "./versions/VersionDiffDisplay";
import { VersionCreateFromLiveSection } from "./versions/VersionCreateFromLiveSection";
import { VersionWorkflowSection } from "./versions/VersionWorkflowSection";
import { orgStructureVersionSourceLabel } from "../../lib/orgStructureVersionLabels";

type PanelMode = "list" | "view" | "compare" | "restore" | "create" | "workflow";

export function OrgStructureVersionsPanel({
  companyId,
  companyName,
}: {
  companyId: string;
  companyName: string;
}) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<PanelMode>("list");
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [compareLeft, setCompareLeft] = useState<string>("");
  const [compareRight, setCompareRight] = useState<string>("");
  const [restoreTitle, setRestoreTitle] = useState("");
  const [restoreDescription, setRestoreDescription] = useState("");

  const listQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-versions"],
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionListResponse }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions`,
        )
      ).data.data,
  });

  const versions = listQuery.data?.versions ?? [];

  const baseVersionLabel = useMemo(() => {
    if (!selectedVersionId) {
      return null;
    }
    const meta = versions.find((v) => v.id === selectedVersionId);
    if (!meta?.baseVersionId) {
      return null;
    }
    const base = versions.find((v) => v.id === meta.baseVersionId);
    return base
      ? `نسخه ${toFarsiNumber(String(base.versionNumber))} — ${base.title}`
      : null;
  }, [versions, selectedVersionId]);

  const selectedMeta = useMemo(
    () => versions.find((v) => v.id === selectedVersionId) ?? null,
    [versions, selectedVersionId],
  );

  const contentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-version-content", selectedVersionId],
    enabled: Boolean(selectedVersionId) && (mode === "view" || mode === "restore"),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionContent }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(selectedVersionId!)}/content`,
        )
      ).data.data,
  });

  const restorePreviewQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-restore-preview", selectedVersionId],
    enabled: mode === "restore" && Boolean(selectedVersionId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            baseVersion: { versionNumber: number; title: string };
            snapshotSummary: Record<string, number>;
            conflicts: { message: string }[];
            hasConflicts: boolean;
            note: string;
          };
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(selectedVersionId!)}/restore-preview`,
        )
      ).data.data,
  });

  const compareQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "org-structure-version-compare",
      compareLeft,
      compareRight,
    ],
    enabled: mode === "compare" && Boolean(compareLeft) && Boolean(compareRight),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: VersionCompareResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/compare`,
          { params: { leftVersionId: compareLeft, rightVersionId: compareRight } },
        )
      ).data.data,
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVersionId || !restoreTitle.trim()) {
        throw new Error("عنوان نسخه جدید الزامی است");
      }
      return (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/from-base/${encodeURIComponent(selectedVersionId)}`,
          {
            title: restoreTitle.trim(),
            description: restoreDescription.trim() || null,
          },
        )
      ).data.data;
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      setSelectedVersionId(created.id);
      setMode("workflow");
      setRestoreTitle("");
      setRestoreDescription("");
    },
  });

  const openView = (id: string) => {
    setSelectedVersionId(id);
    setMode("view");
  };

  const openWorkflow = (id: string) => {
    setSelectedVersionId(id);
    setMode("workflow");
  };

  const openRestore = (v: OrgStructureVersionMeta) => {
    setSelectedVersionId(v.id);
    setRestoreTitle(`بازیابی از نسخه ${v.versionNumber} — ${v.title}`);
    setRestoreDescription(
      `نسخه ساختاری جدید بر اساس Snapshot نسخه ${v.versionNumber} (بدون تغییر ساختار جاری تا زمان انتشار).`,
    );
    setMode("restore");
  };

  if (listQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری تاریخچه نسخه‌ها…
      </div>
    );
  }

  if (listQuery.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        {getApiErrorMessage(listQuery.error, "بارگذاری تاریخچه ناموفق بود.")}
      </p>
    );
  }

  if (mode === "view" && selectedMeta && contentQuery.data) {
    return (
      <VersionSnapshotReadOnlyView
        version={selectedMeta}
        content={contentQuery.data}
        companyName={companyName}
        baseVersionLabel={baseVersionLabel}
        onBack={() => {
          setMode("list");
          setSelectedVersionId(null);
        }}
      />
    );
  }

  if (mode === "workflow" && selectedMeta) {
    return (
      <VersionWorkflowSection
        companyId={companyId}
        version={selectedMeta}
        baseVersionLabel={baseVersionLabel}
        onBack={() => {
          setMode("list");
          setSelectedVersionId(null);
        }}
        onViewSnapshot={() => openView(selectedMeta.id)}
      />
    );
  }

  if (mode === "view" && contentQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        بارگذاری Snapshot نسخه…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-secondary">
        نسخه‌های رسمی ساختار سازمانی مستقل از ساختار جاری هستند. بازیابی فقط یک نسخهٔ
        پیشنهادی جدید می‌سازد و پس از تصویب و انتشار، جایگزین نسخه جاری می‌شود.
      </p>

      {mode === "create" ? (
        <VersionCreateFromLiveSection
          companyId={companyId}
          onCancel={() => setMode("list")}
          onCreated={(version) => {
            setSelectedVersionId(version.id);
            setMode("workflow");
          }}
        />
      ) : null}

      {mode === "list" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={() => setMode("create")}
            >
              ثبت نسخه از ساختار جاری
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setMode("compare");
                if (versions[0]) {
                  setCompareRight(versions[0].id);
                }
                if (versions[1]) {
                  setCompareLeft(versions[1].id);
                }
              }}
              disabled={versions.length < 2}
            >
              مقایسه دو نسخه
            </Button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="min-w-full text-right text-sm">
              <thead className="border-b border-border bg-background/80 text-xs text-text-secondary">
                <tr>
                  <th className="px-3 py-2 font-medium">نسخه</th>
                  <th className="px-3 py-2 font-medium">عنوان</th>
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  <th className="px-3 py-2 font-medium">ایجاد</th>
                  <th className="px-3 py-2 font-medium">انتشار</th>
                  <th className="px-3 py-2 font-medium">تصویب</th>
                  <th className="px-3 py-2 font-medium">تاریخ اثر</th>
                  <th className="px-3 py-2 font-medium">اقدام</th>
                </tr>
              </thead>
              <tbody>
                {versions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-6 text-center text-text-secondary">
                      هنوز نسخه‌ای ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  versions.map((v) => (
                    <VersionRow
                      key={v.id}
                      version={v}
                      isOperational={
                        listQuery.data?.operationalVersionId === v.id ||
                        Boolean(v.isOperationalForCompany)
                      }
                      onView={() => openView(v.id)}
                      onWorkflow={() => openWorkflow(v.id)}
                      onRestore={() => openRestore(v)}
                      baseVersionLabel={
                        v.baseVersionId
                          ? versions.find((b) => b.id === v.baseVersionId)
                          : undefined
                      }
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {mode === "compare" ? (
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <button
            type="button"
            className="text-sm font-semibold text-primary"
            onClick={() => setMode("list")}
          >
            ← بازگشت به فهرست
          </button>
          <CompareVersionSelectors
            versions={versions}
            compareLeft={compareLeft}
            compareRight={compareRight}
            onLeft={setCompareLeft}
            onRight={setCompareRight}
          />
          {compareQuery.isLoading ? (
            <VersionPanelLoading />
          ) : compareQuery.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(compareQuery.error, "مقایسه ناموفق بود.")}
            </p>
          ) : compareQuery.data ? (
            <VersionDiffDisplay diff={compareQuery.data} />
          ) : (
            <p className="text-sm text-text-secondary">دو نسخه را انتخاب کنید.</p>
          )}
        </section>
      ) : null}

      {mode === "restore" && selectedMeta ? (
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <button
            type="button"
            className="text-sm font-semibold text-primary"
            onClick={() => setMode("list")}
          >
            ← بازگشت
          </button>
          <h3 className="text-base font-bold text-text-primary">
            مبنای نسخه جدید از نسخه{" "}
            {toFarsiNumber(String(selectedMeta.versionNumber))}
          </h3>
          {restorePreviewQuery.isLoading ? (
            <VersionPanelLoading />
          ) : restorePreviewQuery.data ? (
            <>
              <p className="text-sm text-text-secondary">{restorePreviewQuery.data.note}</p>
              <p className="text-xs text-text-secondary">
                مبنای بازیابی: نسخه{" "}
                {toFarsiNumber(String(restorePreviewQuery.data.baseVersion.versionNumber))}{" "}
                «{restorePreviewQuery.data.baseVersion.title}»
              </p>
              {restorePreviewQuery.data.hasConflicts ? (
                <RestoreConflictList conflicts={restorePreviewQuery.data.conflicts} />
              ) : (
                <p className="rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
                  تعارضی با انتساب‌های فعلی کارکنان گزارش نشد.
                </p>
              )}
            </>
          ) : null}
          <label className="block text-sm font-medium text-text-primary">
            عنوان نسخه جدید
            <input
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={restoreTitle}
              onChange={(e) => setRestoreTitle(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            توضیحات
            <textarea
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              rows={3}
              value={restoreDescription}
              onChange={(e) => setRestoreDescription(e.target.value)}
            />
          </label>
          {restoreMutation.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(restoreMutation.error, "ایجاد نسخه ناموفق بود.")}
            </p>
          ) : null}
          {restoreMutation.isSuccess ? (
            <p className="text-sm text-success">
              نسخه پیشنهادی ایجاد شد. از فهرست می‌توانید آن را تصویب و منتشر کنید.
            </p>
          ) : null}
          <Button
            type="button"
            variant="primary"
            disabled={restoreMutation.isPending || !restoreTitle.trim()}
            onClick={() => restoreMutation.mutate()}
          >
            {restoreMutation.isPending ? "در حال ثبت…" : "ایجاد نسخه پیشنهادی از این Snapshot"}
          </Button>
        </section>
      ) : null}
    </div>
  );
}

function VersionRow({
  version: v,
  isOperational,
  onView,
  onWorkflow,
  onRestore,
  baseVersionLabel,
}: {
  version: OrgStructureVersionMeta;
  isOperational: boolean;
  onView: () => void;
  onWorkflow: () => void;
  onRestore: () => void;
  baseVersionLabel?: OrgStructureVersionMeta;
}) {
  return (
    <tr className="border-b border-border/60 hover:bg-background/40">
      <td className="px-3 py-2 font-semibold">
        {toFarsiNumber(String(v.versionNumber))}
        {isOperational ? (
          <span className="mr-2 rounded-full bg-success/15 px-2 py-0.5 text-[10px] text-success">
            عملیاتی
          </span>
        ) : v.isPendingOperationalActivation ? (
          <span className="mr-2 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">
            غیرعملیاتی
          </span>
        ) : null}
      </td>
      <td className="px-3 py-2 max-w-[14rem]">
        <div className="font-medium">{v.title}</div>
        {v.description ? (
          <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{v.description}</p>
        ) : null}
        <p className="mt-1 text-[10px] text-text-secondary">
          {orgStructureVersionSourceLabel[v.source] ?? v.source}
        </p>
        {baseVersionLabel ? (
          <p className="text-[10px] text-text-secondary">
            مبنا: نسخه {toFarsiNumber(String(baseVersionLabel.versionNumber))}
          </p>
        ) : null}
      </td>
      <td className="px-3 py-2">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${versionStatusClass(v.status)}`}
        >
          {orgStructureVersionStatusLabel[v.status] ?? v.status}
        </span>
      </td>
      <td className="px-3 py-2 text-xs">
        {formatPersianDate(v.createdAt.slice(0, 10))}
        <br />
        <span className="text-text-secondary">{v.createdByName ?? "—"}</span>
      </td>
      <td className="px-3 py-2 text-xs">
        {v.publishedAt ? formatPersianDate(v.publishedAt.slice(0, 10)) : "—"}
      </td>
      <td className="px-3 py-2 text-xs">
        {v.approvedAt ? formatPersianDate(v.approvedAt.slice(0, 10)) : "—"}
        <br />
        <span className="text-text-secondary">{v.approvedByName ?? ""}</span>
      </td>
      <td className="px-3 py-2 text-xs">
        {v.validFrom ? formatPersianDate(v.validFrom) : "—"}
        {v.validTo ? (
          <>
            <br />
            <span className="text-text-secondary">تا {formatPersianDate(v.validTo)}</span>
          </>
        ) : null}
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-col gap-1">
          <button type="button" className="text-xs font-semibold text-primary" onClick={onView}>
            مشاهده
          </button>
          {v.status === "PROPOSED" ||
          v.status === "APPROVED" ||
          v.status === "PUBLISHED" ||
          v.status === "SUPERSEDED" ? (
            <button
              type="button"
              className="text-xs font-semibold text-primary"
              onClick={onWorkflow}
            >
              {v.status === "PROPOSED"
                ? "تصویب"
                : v.status === "APPROVED"
                  ? "انتشار"
                  : isOperational
                    ? "عملیاتی"
                    : "عملیاتی‌سازی"}
            </button>
          ) : null}
          <button type="button" className="text-xs font-semibold text-primary" onClick={onRestore}>
            مبنای نسخه جدید
          </button>
        </div>
      </td>
    </tr>
  );
}

function CompareVersionSelectors({
  versions,
  compareLeft,
  compareRight,
  onLeft,
  onRight,
}: {
  versions: OrgStructureVersionMeta[];
  compareLeft: string;
  compareRight: string;
  onLeft: (v: string) => void;
  onRight: (v: string) => void;
}) {
  const label = (id: string) => {
    const v = versions.find((row) => row.id === id);
    return v
      ? `نسخه ${toFarsiNumber(String(v.versionNumber))} — ${v.title}`
      : "";
  };
  const versionOptions = versions.map((v) => ({
    id: v.id,
    label: label(v.id),
  }));
  return (
    <div className="space-y-2">
      <p className="text-xs text-text-secondary">
        جهت نمایش تغییرات همیشه بر اساس شماره نسخه (قدیمی‌تر → جدیدتر) است، حتی اگر
        ترتیب انتخاب معکوس باشد.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">
        نسخه قدیمی‌تر (مبدا)
        <div className="mt-1">
          <SearchableListSelect
            options={versionOptions}
            value={compareLeft}
            selectedLabel={compareLeft ? label(compareLeft) : undefined}
            emptyLabel="انتخاب کنید"
            searchPlaceholder="جستجو عنوان نسخه…"
            className="h-10"
            onChange={(id) => onLeft(id)}
          />
        </div>
      </label>
      <label className="text-sm">
        نسخه جدیدتر (مقصد)
        <div className="mt-1">
          <SearchableListSelect
            options={versionOptions}
            value={compareRight}
            selectedLabel={compareRight ? label(compareRight) : undefined}
            emptyLabel="انتخاب کنید"
            searchPlaceholder="جستجو عنوان نسخه…"
            className="h-10"
            onChange={(id) => onRight(id)}
          />
        </div>
      </label>
      </div>
    </div>
  );
}

function VersionPanelLoading() {
  return (
    <div className="flex items-center gap-2 text-sm text-text-secondary">
      <LoaderCircle className="size-4 animate-spin" />
      در حال پردازش…
    </div>
  );
}

function RestoreConflictList({ conflicts }: { conflicts: { message: string }[] }) {
  return (
    <div className="rounded-xl border border-warning/40 bg-warning/5 p-3">
      <p className="text-sm font-bold text-warning">هشدار تعارض با وضعیت فعلی کارکنان</p>
      <ul className="mt-2 list-disc pr-5 text-sm text-text-secondary">
        {conflicts.map((c, i) => (
          <li key={i}>{c.message}</li>
        ))}
      </ul>
    </div>
  );
}