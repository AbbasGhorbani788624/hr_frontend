import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "../../../../lib/api";
import type { StructurePlacementAdapter } from "../../../../lib/structure-adapters/types";
import { Button } from "../../../ui/Button";
import { Modal } from "../../../ui/Modal";
import { PersianDatePicker } from "../../../ui/PersianDatePicker";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../../../ui/tableStyles";
import { DebouncedSearchField, useDebouncedSearch } from "../../../../hooks/useDebouncedSearch";
import { PaginationControls } from "../../../ui/PaginationControls";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";
import { formatPersianDate } from "../../../profile/profileTableUtils";
import { VersionDraftImportWizard } from "./VersionDraftImportWizard";

const pageSize = 10;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function VersionDraftEmployeePlacementSection({
  companyId,
  versionId,
  adapter,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  adapter: StructurePlacementAdapter;
  onMutated: () => Promise<void>;
}) {
  const [page, setPage] = useState(1);
  const { draft: searchDraft, setDraft: setSearchDraft, query: search } = useDebouncedSearch();
  const [filterPositionId, setFilterPositionId] = useState("");
  const [filterJobId, setFilterJobId] = useState("");

  const [placementEmployeeId, setPlacementEmployeeId] = useState<string | null>(null);
  const [detailEmployeeId, setDetailEmployeeId] = useState<string | null>(null);
  const [placementForm, setPlacementForm] = useState({
    positionEntityId: "",
    jobEntityId: "",
    workDepartmentEntityId: "",
    startDate: todayIso(),
    previousPositionEndDate: todayIso(),
  });

  const catalogsQuery = useQuery({
    queryKey: ["draft-placement-catalogs", companyId, versionId],
    queryFn: () => adapter.getCatalogs(),
  });

  const listQuery = useQuery({
    queryKey: [
      "draft-placement-rows",
      companyId,
      versionId,
      page,
      search,
      filterPositionId,
      filterJobId,
    ],
    queryFn: () => adapter.listEmployeeRows({ page, limit: pageSize, search }),
  });

  const filteredRows = useMemo(() => {
    let rows = listQuery.data?.rows ?? [];
    if (filterPositionId) {
      rows = rows.filter((row) => row.activePositionId === filterPositionId);
    }
    if (filterJobId) {
      rows = rows.filter((row) => row.activeJobId === filterJobId);
    }
    return rows;
  }, [listQuery.data?.rows, filterPositionId, filterJobId]);

  const detailQuery = useQuery({
    queryKey: ["draft-employee-assignments", companyId, versionId, detailEmployeeId],
    enabled: Boolean(detailEmployeeId),
    queryFn: () => adapter.getEmployeeAssignments(detailEmployeeId!),
  });

  const placementName = useMemo(() => {
    if (!placementEmployeeId) return "";
    return listQuery.data?.rows.find((row) => row.employeeId === placementEmployeeId)?.displayName;
  }, [placementEmployeeId, listQuery.data?.rows]);

  const savePlacementMutation = useMutation({
    mutationFn: async () => {
      if (!placementEmployeeId) return;
      await adapter.applyPlacement(placementEmployeeId, {
        positionEntityId: placementForm.positionEntityId,
        jobEntityId: placementForm.jobEntityId,
        workDepartmentEntityId: placementForm.workDepartmentEntityId || null,
        startDate: placementForm.startDate,
        previousPositionEndDate: placementForm.previousPositionEndDate,
      });
    },
    onSuccess: async () => {
      toast.success("انتساب در Snapshot ذخیره شد");
      setPlacementEmployeeId(null);
      await adapter.invalidateQueries();
      await onMutated();
      await listQuery.refetch();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "ذخیره انتساب ناموفق بود")),
  });

  const endPositionMutation = useMutation({
    mutationFn: ({ rowId, endDate }: { rowId: string; endDate: string }) =>
      adapter.endPositionAssignment(rowId, endDate),
    onSuccess: async () => {
      toast.success("انتساب پست پایان یافت");
      await adapter.invalidateQueries();
      await onMutated();
      await detailQuery.refetch();
      await listQuery.refetch();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "پایان انتساب ناموفق بود")),
  });

  const changeJobMutation = useMutation({
    mutationFn: ({
      employeeId,
      rowId,
      newJobEntityId,
      effectiveDate,
    }: {
      employeeId: string;
      rowId: string;
      newJobEntityId: string;
      effectiveDate: string;
    }) =>
      adapter.changeJobAssignment(employeeId, rowId, {
        newJobEntityId,
        effectiveDate,
        isPrimary: true,
      }),
    onSuccess: async () => {
      toast.success("انتساب شغل به‌روز شد");
      await adapter.invalidateQueries();
      await onMutated();
      await detailQuery.refetch();
      await listQuery.refetch();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "تغییر شغل ناموفق بود")),
  });

  const positions = catalogsQuery.data?.positions ?? [];
  const jobs = catalogsQuery.data?.jobs ?? [];
  const departments = catalogsQuery.data?.departments ?? [];
  const totalPages = listQuery.data?.totalPages ?? 1;

  const openPlacement = (employeeId: string, row: (typeof filteredRows)[0]) => {
    setPlacementEmployeeId(employeeId);
    const start = todayIso();
    setPlacementForm({
      positionEntityId: row.activePositionId ?? "",
      jobEntityId: row.activeJobId ?? "",
      workDepartmentEntityId: "",
      startDate: start,
      previousPositionEndDate: start,
    });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <header>
          <h3 className="font-bold text-text-primary">انتساب کارکنان (Snapshot)</h3>
          <p className="mt-1 text-xs text-text-secondary">
            فهرست کارمندان از Live خوانده می‌شود (فقط برای انتخاب شخص)； پست و شغل نمایش‌داده‌شده
            و تمام ویرایش‌ها فقط در Snapshot این نسخه است. پیوند پست–شغل از انتساب‌ها مشتق می‌شود.
          </p>
        </header>

        <DebouncedSearchField
          value={searchDraft}
          onChange={(value) => {
            setSearchDraft(value);
            setPage(1);
          }}
          placeholder="جستجو نام یا کد پرسنلی…"
          wrapperClassName="w-full sm:max-w-md"
        />

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">
            فیلتر پست (Snapshot)
            <select
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              value={filterPositionId}
              onChange={(event) => setFilterPositionId(event.target.value)}
            >
              <option value="">همه</option>
              {positions.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                  {row.capacity != null ? ` (ظرفیت ${row.capacity})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            فیلتر شغل (Snapshot)
            <select
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              value={filterJobId}
              onChange={(event) => setFilterJobId(event.target.value)}
            >
              <option value="">همه</option>
              {jobs.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        {listQuery.isLoading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" />
            بارگذاری…
          </div>
        ) : (
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[40rem] ${dataTableClassName}`}>
              <thead>
                <tr>
                  <th className={dataTableHeadCellClassName}>کارمند</th>
                  <th className={dataTableHeadCellClassName}>پست (Snapshot)</th>
                  <th className={dataTableHeadCellClassName}>شغل (Snapshot)</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.employeeId} className="border-b border-border last:border-0">
                    <td className={dataTableBodyCellClassName}>
                      {row.displayName}
                      {row.employeeCode ? (
                        <span className="mr-2 font-mono text-xs text-text-secondary" dir="ltr">
                          {row.employeeCode}
                        </span>
                      ) : null}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.activePositionTitle ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>{row.activeJobTitle ?? "—"}</td>
                    <td className={dataTableBodyCellClassName}>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          onClick={() => openPlacement(row.employeeId, row)}
                        >
                          انتساب
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          onClick={() => setDetailEmployeeId(row.employeeId)}
                        >
                          تاریخچه
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationControls
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          className="justify-center"
        />
      </section>

      <VersionDraftImportWizard
        companyId={companyId}
        versionId={versionId}
        onImported={async () => {
          await adapter.invalidateQueries();
          await onMutated();
          await listQuery.refetch();
        }}
      />

      <Modal
        open={Boolean(placementEmployeeId)}
        onClose={() => setPlacementEmployeeId(null)}
        title={`انتساب Snapshot — ${placementName ?? ""}`}
      >
        <div className="space-y-3 text-sm">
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
                <option key={row.id} value={row.id}>
                  {row.title}
                  {row.capacity != null ? ` · ظرفیت ${row.capacity}` : ""}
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
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-text-secondary">واحد کاری</span>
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
                <option key={row.id} value={row.id}>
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
                setPlacementForm((form) => ({
                  ...form,
                  startDate: value ?? todayIso(),
                  previousPositionEndDate: value ?? todayIso(),
                }))
              }
            />
          </label>
          <Button
            type="button"
            className="w-full"
            disabled={
              !placementForm.positionEntityId ||
              !placementForm.jobEntityId ||
              savePlacementMutation.isPending
            }
            onClick={() => savePlacementMutation.mutate()}
          >
            ذخیره انتساب
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(detailEmployeeId)}
        onClose={() => setDetailEmployeeId(null)}
        title="تاریخچه انتساب در Snapshot"
      >
        {detailQuery.isLoading ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <div className="space-y-4 text-xs">
            <AssignmentHistoryBlock
              title="انتساب پست"
              rows={(detailQuery.data?.positionAssignments ?? []).map((row) => ({
                id: row.id,
                label: `${positions.find((p) => p.id === row.positionEntityId)?.title ?? row.positionEntityId} · ${row.status} · ${row.isPrimary ? "PRIMARY" : "غیر PRIMARY"}`,
                start: row.startDate,
                end: row.endDate,
                canEnd: row.status === "ACTIVE",
              }))}
              onEnd={(id) => endPositionMutation.mutate({ rowId: id, endDate: todayIso() })}
            />
            <AssignmentHistoryBlock
              title="انتساب شغل"
              rows={(detailQuery.data?.jobAssignments ?? []).map((row) => ({
                id: row.id,
                label: `${jobs.find((j) => j.id === row.jobEntityId)?.title ?? row.jobEntityId} · ${row.status} · ${row.isPrimary ? "PRIMARY" : "غیر PRIMARY"}`,
                start: row.startDate,
                end: row.endDate,
                canEnd: false,
              }))}
            />
            {detailQuery.data?.jobAssignments?.find((row) => row.status === "ACTIVE") ? (
              <JobChangeForm
                jobs={jobs}
                onChange={(newJobEntityId) => {
                  const active = detailQuery.data!.jobAssignments.find(
                    (row) => row.status === "ACTIVE" && row.isPrimary,
                  );
                  if (!active || !detailEmployeeId) return;
                  changeJobMutation.mutate({
                    employeeId: detailEmployeeId,
                    rowId: active.id,
                    newJobEntityId,
                    effectiveDate: todayIso(),
                  });
                }}
              />
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}

function AssignmentHistoryBlock({
  title,
  rows,
  onEnd,
}: {
  title: string;
  rows: {
    id: string;
    label: string;
    start: string;
    end: string | null;
    canEnd: boolean;
  }[];
  onEnd?: (id: string) => void;
}) {
  return (
    <div>
      <p className="font-semibold text-text-primary">{title}</p>
      <ul className="mt-2 space-y-2">
        {rows.length === 0 ? (
          <li className="text-text-secondary">—</li>
        ) : (
          rows.map((row) => (
            <li key={row.id} className="rounded-lg border border-border bg-surface p-2">
              <div>{row.label}</div>
              <div className="text-text-secondary">
                {formatPersianDate(row.start)} — {row.end ? formatPersianDate(row.end) : "باز"}
              </div>
              {row.canEnd && onEnd ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-2 h-7 px-2 text-[10px]"
                  onClick={() => onEnd(row.id)}
                >
                  پایان انتساب
                </Button>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function JobChangeForm({
  jobs,
  onChange,
}: {
  jobs: { id: string; title: string }[];
  onChange: (jobId: string) => void;
}) {
  const [jobId, setJobId] = useState("");
  return (
    <div className="rounded-lg border border-border p-2">
      <p className="font-semibold">تغییر شغل فعال</p>
      <select
        className="mt-2 h-9 w-full rounded-lg border border-border px-2"
        value={jobId}
        onChange={(event) => setJobId(event.target.value)}
      >
        <option value="">شغل جدید…</option>
        {jobs.map((row) => (
          <option key={row.id} value={row.id}>
            {row.title}
          </option>
        ))}
      </select>
      <Button
        type="button"
        className="mt-2 h-8 w-full text-xs"
        disabled={!jobId}
        onClick={() => onChange(jobId)}
      >
        اعمال تغییر شغل
      </Button>
    </div>
  );
}