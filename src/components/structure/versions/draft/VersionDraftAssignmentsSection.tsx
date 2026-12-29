import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../../../lib/api";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import {
  applyDraftEmployeePlacement,
  applyDraftImport,
  fetchDraftImportCatalog,
  fetchDraftImportSources,
  previewDraftImport,
} from "../../../../lib/orgStructureVersionDraftApi";
import { effectiveVersionPositionJobLinks } from "../../../../lib/deriveVersionPositionJobLinks";
import { Button } from "../../../ui/Button";
import { Modal } from "../../../ui/Modal";
import { PersianDatePicker } from "../../../ui/PersianDatePicker";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../../../ui/tableStyles";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

type EmployeeRow = {
  id: string;
  employeeCode: string | null;
  person: { firstName: string; lastName: string };
};

export function VersionDraftAssignmentsSection({
  companyId,
  versionId,
  content,
  positions,
  jobs,
  departments,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  content: OrgStructureVersionContent;
  positions: OrgStructureVersionContent["positions"];
  jobs: OrgStructureVersionContent["jobs"];
  departments: OrgStructureVersionContent["departments"];
  onMutated: () => Promise<void>;
}) {
  const derivedLinks = useMemo(() => effectiveVersionPositionJobLinks(content), [content]);

  const employeesInSnapshot = useMemo(() => {
    const map = new Map<
      string,
      { name: string; code: string | null; positionId?: string; jobId?: string }
    >();
    for (const row of content.employeePositionAssignments ?? []) {
      const current = map.get(row.employeeId) ?? {
        name: row.employeeDisplayName,
        code: row.employeeCode,
      };
      if (row.status === "ACTIVE" && row.isPrimary) {
        current.positionId = row.positionEntityId;
      }
      map.set(row.employeeId, current);
    }
    for (const row of content.employeeJobAssignments ?? []) {
      const current = map.get(row.employeeId) ?? {
        name: row.employeeDisplayName,
        code: row.employeeCode,
      };
      if (row.status === "ACTIVE" && row.isPrimary) {
        current.jobId = row.jobEntityId;
      }
      map.set(row.employeeId, current);
    }
    return [...map.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, "fa"));
  }, [content]);

  const [placementOpen, setPlacementOpen] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);
  const [placementForm, setPlacementForm] = useState({
    positionEntityId: "",
    jobEntityId: "",
    workDepartmentEntityId: "",
    startDate: todayIso(),
    previousPositionEndDate: todayIso(),
  });

  const employeeSearchQuery = useQuery({
    queryKey: ["company", companyId, "draft-assignment-employee-search", employeeSearch],
    queryFn: async () => {
      const res = await api.get<{ success: true; data: EmployeeRow[] }>(
        `/companies/${encodeURIComponent(companyId)}/employees`,
        { params: { search: employeeSearch, page: 1, limit: 8, employmentStatus: "ACTIVE" } },
      );
      return res.data.data;
    },
    enabled: placementOpen && employeeSearch.trim().length >= 2,
  });

  const placementMutation = useMutation({
    mutationFn: () =>
      applyDraftEmployeePlacement(companyId, versionId, selectedEmployee!.id, {
        positionEntityId: placementForm.positionEntityId,
        jobEntityId: placementForm.jobEntityId,
        workDepartmentEntityId: placementForm.workDepartmentEntityId || null,
        startDate: placementForm.startDate,
        previousPositionEndDate: placementForm.previousPositionEndDate,
      }),
    onSuccess: async () => {
      toast.success("انتساب در Snapshot ثبت شد");
      setPlacementOpen(false);
      setSelectedEmployee(null);
      await onMutated();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "ثبت انتساب ناموفق بود")),
  });

  const positionTitle = (id?: string) =>
    positions.find((row) => row.entityId === id)?.title ?? id ?? "—";
  const jobTitle = (id?: string) => jobs.find((row) => row.entityId === id)?.title ?? id ?? "—";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-text-primary">انتساب‌های کارمند (Snapshot)</h3>
            <p className="mt-1 text-xs text-text-secondary">
              پیوند پست–شغل از همین انتساب‌ها مشتق می‌شود؛ تب جداگانهٔ نیازمندی پست–شغل حذف شده
              است.
            </p>
          </div>
          <Button type="button" onClick={() => setPlacementOpen(true)}>
            ثبت / تغییر انتساب
          </Button>
        </header>

        <table className={`${dataTableClassName} mt-4`}>
          <thead>
            <tr>
              <th className={dataTableHeadCellClassName}>کارمند</th>
              <th className={dataTableHeadCellClassName}>پست فعال</th>
              <th className={dataTableHeadCellClassName}>شغل فعال</th>
            </tr>
          </thead>
          <tbody>
            {employeesInSnapshot.length === 0 ? (
              <tr>
                <td className={dataTableBodyCellClassName} colSpan={3}>
                  هنوز انتسابی در این نسخه نیست؛ از Import یا ثبت دستی استفاده کنید.
                </td>
              </tr>
            ) : (
              employeesInSnapshot.map(([employeeId, row]) => (
                <tr key={employeeId}>
                  <td className={dataTableBodyCellClassName}>
                    {row.name}
                    {row.code ? ` (${row.code})` : ""}
                  </td>
                  <td className={dataTableBodyCellClassName}>{positionTitle(row.positionId)}</td>
                  <td className={dataTableBodyCellClassName}>{jobTitle(row.jobId)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <h4 className="mt-6 text-sm font-semibold text-text-primary">
          پیوندهای مشتق‌شده پست–شغل ({derivedLinks.length})
        </h4>
        <ul className="mt-2 space-y-1 text-xs text-text-secondary">
          {derivedLinks.length === 0 ? (
            <li>—</li>
          ) : (
            derivedLinks.map((link) => (
              <li key={`${link.positionEntityId}-${link.jobEntityId}`}>
                {link.positionTitle} ↔ {link.jobTitle} ({link.employeeCountAtCapture} نفر)
              </li>
            ))
          )}
        </ul>
      </section>

      <VersionDraftImportBlock
        companyId={companyId}
        versionId={versionId}
        onMutated={onMutated}
      />

      <Modal
        isOpen={placementOpen}
        onClose={() => setPlacementOpen(false)}
        title="انتساب کارمند در Snapshot"
      >
        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-text-secondary">جستجوی کارمند (حداقل ۲ حرف)</span>
            <input
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3"
              value={employeeSearch}
              onChange={(event) => setEmployeeSearch(event.target.value)}
            />
          </label>
          {employeeSearchQuery.isFetching ? (
            <LoaderCircle className="size-4 animate-spin text-text-secondary" />
          ) : null}
          <ul className="max-h-32 space-y-1 overflow-auto">
            {(employeeSearchQuery.data ?? []).map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  className={`w-full rounded-lg px-2 py-1 text-right hover:bg-surface ${
                    selectedEmployee?.id === row.id ? "bg-primary/10" : ""
                  }`}
                  onClick={() => setSelectedEmployee(row)}
                >
                  {row.person.firstName} {row.person.lastName}
                  {row.employeeCode ? ` (${row.employeeCode})` : ""}
                </button>
              </li>
            ))}
          </ul>

          <label className="block">
            <span className="text-text-secondary">پست</span>
            <select
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3"
              value={placementForm.positionEntityId}
              onChange={(event) =>
                setPlacementForm((form) => ({ ...form, positionEntityId: event.target.value }))
              }
            >
              <option value="">—</option>
              {positions.map((row) => (
                <option key={row.entityId} value={row.entityId}>
                  {row.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-text-secondary">شغل</span>
            <select
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3"
              value={placementForm.jobEntityId}
              onChange={(event) =>
                setPlacementForm((form) => ({ ...form, jobEntityId: event.target.value }))
              }
            >
              <option value="">—</option>
              {jobs.map((row) => (
                <option key={row.entityId} value={row.entityId}>
                  {row.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-text-secondary">واحد کاری (اختیاری)</span>
            <select
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3"
              value={placementForm.workDepartmentEntityId}
              onChange={(event) =>
                setPlacementForm((form) => ({
                  ...form,
                  workDepartmentEntityId: event.target.value,
                }))
              }
            >
              <option value="">—</option>
              {departments.map((row) => (
                <option key={row.entityId} value={row.entityId}>
                  {row.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-text-secondary">تاریخ شروع</span>
            <PersianDatePicker
              className="mt-1"
              value={placementForm.startDate}
              onChange={(value) =>
                setPlacementForm((form) => ({ ...form, startDate: value ?? todayIso() }))
              }
            />
          </label>

          <Button
            type="button"
            className="w-full"
            disabled={
              !selectedEmployee ||
              !placementForm.positionEntityId ||
              !placementForm.jobEntityId ||
              placementMutation.isPending
            }
            onClick={() => placementMutation.mutate()}
          >
            ذخیره
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function VersionDraftImportBlock({
  companyId,
  versionId,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  onMutated: () => Promise<void>;
}) {
  const sourcesQuery = useQuery({
    queryKey: ["company", companyId, versionId, "draft-import-sources"],
    queryFn: () => fetchDraftImportSources(companyId, versionId),
  });

  const [sourceVersionId, setSourceVersionId] = useState<string>("");
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof fetchDraftImportCatalog>> | null>(
    null,
  );
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [selectedPosAssignments, setSelectedPosAssignments] = useState<string[]>([]);
  const [previewResult, setPreviewResult] = useState<Record<string, unknown> | null>(null);

  const sourceKind = sourceVersionId ? ("VERSION" as const) : ("LIVE" as const);

  const loadCatalogMutation = useMutation({
    mutationFn: () =>
      fetchDraftImportCatalog(companyId, versionId, {
        source: sourceKind,
        sourceVersionId: sourceVersionId || null,
      }),
    onSuccess: (data) => {
      setCatalog(data);
      setPreviewResult(null);
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "بارگذاری فهرست Import ناموفق بود")),
  });

  const selectionBody = useMemo(
    () => ({
      source: sourceKind,
      sourceVersionId: sourceVersionId || null,
      departmentEntityIds: selectedDepts,
      positionEntityIds: selectedPositions,
      employeePositionAssignmentIds: selectedPosAssignments,
      employeeJobAssignmentIds: [] as string[],
      jobEntityIds: [] as string[],
      includeAncestorDepartments: true,
      includeJobDependencies: true,
      includePositionRelations: true,
    }),
    [sourceKind, sourceVersionId, selectedDepts, selectedPositions, selectedPosAssignments],
  );

  const previewMutation = useMutation({
    mutationFn: () => previewDraftImport(companyId, versionId, selectionBody),
    onSuccess: (data) => setPreviewResult(data),
    onError: (error) => toast.error(getApiErrorMessage(error, "پیش‌نمایش Import ناموفق بود")),
  });

  const applyMutation = useMutation({
    mutationFn: () => applyDraftImport(companyId, versionId, selectionBody),
    onSuccess: async () => {
      toast.success("Import اعمال شد");
      setPreviewResult(null);
      await onMutated();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Import ناموفق بود")),
  });

  const blockingIssues =
    (previewResult?.issues as { level: string; message: string }[] | undefined)?.filter(
      (row) => row.level === "BLOCKING",
    ) ?? [];

  return (
    <section className="rounded-2xl border border-dashed border-border bg-background/40 p-4">
      <h3 className="font-bold text-text-primary">Import انتخابی به پیش‌نویس</h3>
      <p className="mt-1 text-xs text-text-secondary">
        از Live یا نسخهٔ دیگر؛ واحد/پست/انتساب را انتخاب کنید. ظرفیت پست و پست مدیر واحد در
        سرور اعتبارسنجی می‌شود.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <select
          className="h-10 min-w-[12rem] rounded-xl border border-border bg-background px-3 text-sm"
          value={sourceVersionId}
          onChange={(event) => setSourceVersionId(event.target.value)}
        >
          <option value="">منبع: ساختار جاری (Live)</option>
          {(sourcesQuery.data?.versions ?? []).map((row) => (
            <option key={row.id} value={row.id}>
              نسخه {row.versionNumber} — {row.title} ({row.status})
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="secondary"
          disabled={loadCatalogMutation.isPending}
          onClick={() => loadCatalogMutation.mutate()}
        >
          بارگذاری فهرست
        </Button>
      </div>

      {catalog ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <CheckboxList
            title="واحدها"
            items={catalog.departments.map((row) => ({ id: row.entityId, label: row.name }))}
            selected={selectedDepts}
            onChange={setSelectedDepts}
          />
          <CheckboxList
            title="پست‌ها"
            items={catalog.positions.map((row) => ({ id: row.entityId, label: row.title }))}
            selected={selectedPositions}
            onChange={setSelectedPositions}
          />
          <CheckboxList
            title="انتساب پست"
            items={catalog.employeePositionAssignments.map((row) => ({
              id: row.id,
              label: `${row.employeeDisplayName}`,
            }))}
            selected={selectedPosAssignments}
            onChange={setSelectedPosAssignments}
          />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!catalog || previewMutation.isPending}
          onClick={() => previewMutation.mutate()}
        >
          پیش‌نمایش
        </Button>
        <Button
          type="button"
          disabled={!catalog || blockingIssues.length > 0 || applyMutation.isPending}
          onClick={() => applyMutation.mutate()}
        >
          اعمال Import
        </Button>
      </div>

      {previewResult ? (
        <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-surface p-2 text-xs text-text-secondary">
          {JSON.stringify(previewResult, null, 2)}
        </pre>
      ) : null}
    </section>
  );
}

function CheckboxList({
  title,
  items,
  selected,
  onChange,
}: {
  title: string;
  items: { id: string; label: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const toggle = (id: string) => {
    onChange(
      selected.includes(id) ? selected.filter((row) => row !== id) : [...selected, id],
    );
  };
  return (
    <div className="rounded-xl border border-border p-2">
      <p className="text-xs font-semibold text-text-primary">{title}</p>
      <ul className="mt-2 max-h-48 space-y-1 overflow-auto text-xs">
        {items.map((row) => (
          <li key={row.id}>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selected.includes(row.id)}
                onChange={() => toggle(row.id)}
              />
              <span>{row.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
