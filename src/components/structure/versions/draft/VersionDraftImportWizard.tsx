import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  applyDraftImport,
  fetchDraftImportCatalog,
  fetchDraftImportSources,
  previewDraftImport,
} from "../../../../lib/orgStructureVersionDraftApi";
import { Button } from "../../../ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../../../ui/tableStyles";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";

type ImportPreview = {
  canApply?: boolean;
  issues?: { level: string; code?: string; message: string }[];
  wouldAdd?: Record<string, number>;
  skippedDuplicates?: Record<string, string[] | number[]>;
};

const countLabels: Record<string, string> = {
  orgLevels: "رده سازمانی",
  departments: "واحد",
  positions: "پست",
  jobs: "شغل",
  jobFamilies: "خانواده شغل",
  jobLevels: "سطح شغل",
  positionRelations: "رابطه پست",
  employeePositionAssignments: "انتساب پست",
  employeeJobAssignments: "انتساب شغل",
};

export function VersionDraftImportWizard({
  companyId,
  versionId,
  onImported,
}: {
  companyId: string;
  versionId: string;
  onImported: () => Promise<void>;
}) {
  const sourcesQuery = useQuery({
    queryKey: ["company", companyId, versionId, "draft-import-sources"],
    queryFn: () => fetchDraftImportSources(companyId, versionId),
  });

  const [sourceVersionId, setSourceVersionId] = useState("");
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof fetchDraftImportCatalog>> | null>(
    null,
  );
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [selectedPosAssignments, setSelectedPosAssignments] = useState<string[]>([]);
  const [selectedJobAssignments, setSelectedJobAssignments] = useState<string[]>([]);
  const [preview, setPreview] = useState<ImportPreview | null>(null);

  const sourceKind = sourceVersionId ? ("VERSION" as const) : ("LIVE" as const);

  const loadCatalogMutation = useMutation({
    mutationFn: () =>
      fetchDraftImportCatalog(companyId, versionId, {
        source: sourceKind,
        sourceVersionId: sourceVersionId || null,
      }),
    onSuccess: (data) => {
      setCatalog(data);
      setPreview(null);
      setSelectedDepts([]);
      setSelectedPositions([]);
      setSelectedJobs([]);
      setSelectedPosAssignments([]);
      setSelectedJobAssignments([]);
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "بارگذاری فهرست Import ناموفق بود")),
  });

  const selectionBody = useMemo(
    () => ({
      source: sourceKind,
      sourceVersionId: sourceVersionId || null,
      departmentEntityIds: selectedDepts,
      positionEntityIds: selectedPositions,
      jobEntityIds: selectedJobs,
      employeePositionAssignmentIds: selectedPosAssignments,
      employeeJobAssignmentIds: selectedJobAssignments,
      includeAncestorDepartments: true,
      includeJobDependencies: true,
      includePositionRelations: true,
    }),
    [
      sourceKind,
      sourceVersionId,
      selectedDepts,
      selectedPositions,
      selectedJobs,
      selectedPosAssignments,
      selectedJobAssignments,
    ],
  );

  const previewMutation = useMutation({
    mutationFn: () => previewDraftImport(companyId, versionId, selectionBody),
    onSuccess: (data) => setPreview(data as ImportPreview),
    onError: (error) => toast.error(getApiErrorMessage(error, "پیش‌نمایش Import ناموفق بود")),
  });

  const applyMutation = useMutation({
    mutationFn: () => applyDraftImport(companyId, versionId, selectionBody),
    onSuccess: async () => {
      toast.success("Import به پیش‌نویس اعمال شد");
      setPreview(null);
      await onImported();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Import ناموفق بود")),
  });

  const blocking = (preview?.issues ?? []).filter((row) => row.level === "BLOCKING");

  return (
    <section className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
      <h4 className="font-bold text-text-primary">Import انتخابی به پیش‌نویس</h4>
      <p className="mt-1 text-xs text-text-secondary">
        از ساختار عملیاتی (Live) یا Snapshot نسخهٔ دیگر — فقط جداول پیش‌نویس تغییر می‌کند.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <select
          className="h-10 min-w-[14rem] rounded-xl border border-border bg-background px-3 text-sm"
          value={sourceVersionId}
          onChange={(event) => setSourceVersionId(event.target.value)}
        >
          <option value="">منبع: Live (ساختار جاری)</option>
          {(sourcesQuery.data?.versions ?? []).map((row) => (
            <option key={row.id} value={row.id}>
              نسخه {row.versionNumber} — {row.title}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="secondary"
          disabled={loadCatalogMutation.isPending}
          onClick={() => loadCatalogMutation.mutate()}
        >
          {loadCatalogMutation.isPending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            "بارگذاری فهرست"
          )}
        </Button>
      </div>

      {catalog ? (
        <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          <ImportCheckboxGroup
            title="واحدها"
            items={catalog.departments.map((row) => ({ id: row.entityId, label: row.name }))}
            selected={selectedDepts}
            onChange={setSelectedDepts}
          />
          <ImportCheckboxGroup
            title="پست‌ها"
            items={catalog.positions.map((row) => ({ id: row.entityId, label: row.title }))}
            selected={selectedPositions}
            onChange={setSelectedPositions}
          />
          <ImportCheckboxGroup
            title="مشاغل"
            items={catalog.jobs.map((row) => ({ id: row.entityId, label: row.title }))}
            selected={selectedJobs}
            onChange={setSelectedJobs}
          />
          <ImportCheckboxGroup
            title="انتساب پست"
            items={catalog.employeePositionAssignments.map((row) => ({
              id: row.id,
              label: row.employeeDisplayName,
            }))}
            selected={selectedPosAssignments}
            onChange={setSelectedPosAssignments}
          />
          <ImportCheckboxGroup
            title="انتساب شغل"
            items={catalog.employeeJobAssignments.map((row) => ({
              id: row.id,
              label: row.employeeDisplayName,
            }))}
            selected={selectedJobAssignments}
            onChange={setSelectedJobAssignments}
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
          پیش‌نمایش Import
        </Button>
        <Button
          type="button"
          disabled={!preview?.canApply || blocking.length > 0 || applyMutation.isPending}
          onClick={() => applyMutation.mutate()}
        >
          تأیید و اعمال
        </Button>
      </div>

      {preview ? (
        <div className="mt-4 space-y-3">
          {preview.wouldAdd ? (
            <div className="rounded-xl border border-border bg-background p-3 text-xs">
              <p className="font-semibold text-text-primary">موارد جدید پس از Import</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {Object.entries(preview.wouldAdd)
                  .filter(([, count]) => count > 0)
                  .map(([key, count]) => (
                    <li key={key} className="rounded-lg bg-surface px-2 py-1">
                      {countLabels[key] ?? key}: {toFarsiNumber(String(count))}
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}

          {(preview.issues ?? []).length > 0 ? (
            <table className={dataTableClassName}>
              <thead>
                <tr>
                  <th className={dataTableHeadCellClassName}>سطح</th>
                  <th className={dataTableHeadCellClassName}>پیام</th>
                </tr>
              </thead>
              <tbody>
                {preview.issues!.map((issue, index) => (
                  <tr key={index}>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className={
                          issue.level === "BLOCKING" ? "text-danger font-semibold" : "text-warning"
                        }
                      >
                        {issue.level === "BLOCKING" ? "مسدودکننده" : issue.level}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>{issue.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-success">مشکل مسدودکننده‌ای در پیش‌نمایش نیست.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function ImportCheckboxGroup({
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
    onChange(selected.includes(id) ? selected.filter((row) => row !== id) : [...selected, id]);
  };
  return (
    <div className="max-h-52 overflow-auto rounded-xl border border-border bg-background p-2">
      <p className="text-xs font-semibold text-text-primary">{title}</p>
      <ul className="mt-2 space-y-1 text-xs">
        {items.length === 0 ? (
          <li className="text-text-secondary">—</li>
        ) : (
          items.map((row) => (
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
          ))
        )}
      </ul>
    </div>
  );
}