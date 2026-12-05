import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Department = { id: string; name: string; code: string | null };

type EntityProfileSummary = {
  id: string;
  version: number;
  status: string;
  activatedAt: string | null;
};

type CompetencyLine = {
  id: string;
  competencyId: string;
  expectedLevelId: string | null;
  competency?: { id: string; name: string; code: string | null };
  expectedLevel?: { id: string; level: number } | null;
};

type CompetencyOption = {
  id: string;
  name: string;
  code: string | null;
};

type LevelOption = { id: string; level: number; title: string | null };

const statusLabel: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_APPROVAL: "در انتظار تأیید",
  ACTIVE: "فعال",
  SUPERSEDED: "جایگزین‌شده",
  REJECTED: "رد شده",
};

const steps = [
  "انتخاب واحد",
  "نسخه و وضعیت",
  "شایستگی‌های مورد انتظار",
  "فعال‌سازی",
];

export function DepartmentExpectationWorkflow({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient();
  const [departmentId, setDepartmentId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [selectedCompetencyId, setSelectedCompetencyId] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState("");
  const [actionError, setActionError] = useState("");

  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "all-active"],
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { items: Department[] };
        }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
          params: { page: 1, pageSize: 100, status: "ACTIVE" },
        })
      ).data.data.items,
  });

  const profilesQuery = useQuery({
    queryKey: ["company", companyId, "entity-profiles", "DEPARTMENT", departmentId],
    enabled: Boolean(departmentId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: EntityProfileSummary[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
          { params: { scope: "DEPARTMENT", departmentId } },
        )
      ).data.data,
  });

  const activeProfile = profilesQuery.data?.find((p) => p.status === "ACTIVE");
  const workingProfile =
    profilesQuery.data?.find((p) => p.id === profileId) ??
    profilesQuery.data?.find((p) => ["DRAFT", "PENDING_APPROVAL"].includes(p.status)) ??
    profilesQuery.data?.[0];

  const linesQuery = useQuery({
    queryKey: ["company", companyId, "profile", workingProfile?.id, "competency-lines"],
    enabled: Boolean(workingProfile?.id),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: CompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });

  const competenciesQuery = useQuery({
    queryKey: ["company", companyId, "competencies", "options"],
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: CompetencyOption[];
          pagination: { total: number };
        }>(`/companies/${encodeURIComponent(companyId)}/competencies`, {
          params: { page: 1, limit: 100 },
        })
      ).data.data,
  });

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "competency-levels", selectedCompetencyId],
    enabled: Boolean(selectedCompetencyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: LevelOption[] }>(
          `/company/competencies/${encodeURIComponent(selectedCompetencyId)}/levels`,
        )
      ).data.data,
  });

  const wizardStep = useMemo(() => {
    if (!departmentId) return 0;
    if (!workingProfile) return 1;
    if (!["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status)) {
      if (workingProfile.status === "ACTIVE") return 3;
      return 1;
    }
  if ((linesQuery.data?.length ?? 0) === 0) return 2;
    return 3;
  }, [departmentId, workingProfile, linesQuery.data]);

  const createDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ success: true; data: { id: string } }>(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
        { scope: "DEPARTMENT", departmentId },
      );
      return res.data.data.id;
    },
    onSuccess: async (id) => {
      toast.success("نسخه پیش‌نویس ایجاد شد.");
      setProfileId(id);
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "entity-profiles", "DEPARTMENT", departmentId],
      });
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "ایجاد نسخه ممکن نشد.")),
  });

  const saveLinesMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("profile");
      const existing = linesQuery.data ?? [];
      const lines = [
        ...existing.map((line) => ({
          competencyId: line.competencyId,
          expectedLevelId: line.expectedLevelId,
        })),
      ];
      if (selectedCompetencyId && !lines.some((l) => l.competencyId === selectedCompetencyId)) {
        lines.push({
          competencyId: selectedCompetencyId,
          expectedLevelId: selectedLevelId || null,
        });
      }
      await api.put(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/competency-lines`,
        { competencies: lines },
      );
    },
    onSuccess: async () => {
      toast.success("انتظارات شایستگی ذخیره شد.");
      setSelectedCompetencyId("");
      setSelectedLevelId("");
      await linesQuery.refetch();
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "ذخیره خطوط ناموفق بود.")),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/competency-section/submit`,
      );
    },
    onSuccess: async () => {
      toast.success("برای تأیید ارسال شد.");
      await profilesQuery.refetch();
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "ارسال برای تأیید ناموفق بود.")),
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/apply`,
        {},
      );
    },
    onSuccess: async () => {
      toast.success("نسخه فعال شد.");
      await profilesQuery.refetch();
      await queryClient.invalidateQueries({ queryKey: ["company", companyId, "setup-progress"] });
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "فعال‌سازی ناموفق بود.")),
  });

  return (
    <div className="space-y-6">
      <nav aria-label="مراحل انتظار سازمان" className="grid gap-2 sm:grid-cols-4">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`rounded-xl border px-3 py-2 text-center text-xs ${
              wizardStep === index
                ? "border-primary bg-primary-light/30 font-bold text-primary"
                : wizardStep > index
                  ? "border-success/40 bg-success/5 text-success"
                  : "border-border bg-surface text-text-secondary"
            }`}
          >
            <span className="block font-medium">{toFarsiNumber(String(index + 1))}</span>
            {label}
          </div>
        ))}
      </nav>

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <h2 className="text-sm font-bold text-text-primary">۱. واحد سازمانی</h2>
        {departmentsQuery.isLoading ? (
          <LoaderCircle className="size-5 animate-spin text-primary" />
        ) : (departmentsQuery.data ?? []).length === 0 ? (
          <p className="text-sm text-text-secondary">
            ابتدا در بخش واحدهای سازمانی حداقل یک واحد بسازید.
          </p>
        ) : (
          <select
            value={departmentId}
            onChange={(event) => {
              setDepartmentId(event.target.value);
              setProfileId("");
              setActionError("");
            }}
            className="h-10 w-full max-w-md rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">انتخاب واحد…</option>
            {(departmentsQuery.data ?? []).map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        )}
      </section>

      {departmentId ? (
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold text-text-primary">۲. نسخهٔ انتظارات</h2>
          {profilesQuery.isLoading ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (
            <>
              {activeProfile ? (
                <p className="text-xs text-success">
                  نسخهٔ فعال: {toFarsiNumber(String(activeProfile.version))} —{" "}
                  {statusLabel[activeProfile.status] ?? activeProfile.status}
                </p>
              ) : (
                <p className="text-xs text-warning">
                  هنوز نسخهٔ فعالی برای این واحد ندارید.
                </p>
              )}
              {workingProfile ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span>
                    در حال کار روی نسخه {toFarsiNumber(String(workingProfile.version))}
                  </span>
                  <span className="rounded-lg bg-background px-2 py-1 text-xs">
                    {statusLabel[workingProfile.status] ?? workingProfile.status}
                  </span>
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={() => void createDraftMutation.mutate()}
                  disabled={createDraftMutation.isPending}
                  className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
                >
                  ایجاد نسخه پیش‌نویس
                </Button>
              )}
              {workingProfile &&
              ["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status) &&
              workingProfile.id !== profileId ? (
                <button
                  type="button"
                  className="text-xs text-primary underline"
                  onClick={() => setProfileId(workingProfile.id)}
                >
                  انتخاب این نسخه برای ویرایش
                </button>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {workingProfile && ["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status) ? (
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold text-text-primary">۳. شایستگی‌های مورد انتظار</h2>
          <ul className="space-y-2 text-sm">
            {(linesQuery.data ?? []).map((line) => (
              <li
                key={line.id}
                className="flex justify-between rounded-lg border border-border px-3 py-2"
              >
                <span>{line.competency?.name ?? line.competencyId}</span>
                <span className="text-text-secondary">
                  سطح {toFarsiNumber(String(line.expectedLevel?.level ?? "—"))}
                </span>
              </li>
            ))}
          </ul>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={selectedCompetencyId}
              onChange={(event) => {
                setSelectedCompetencyId(event.target.value);
                setSelectedLevelId("");
              }}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="">افزودن شایستگی…</option>
              {(competenciesQuery.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={selectedLevelId}
              disabled={!selectedCompetencyId}
              onChange={(event) => setSelectedLevelId(event.target.value)}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="">سطح مورد انتظار…</option>
              {(levelsQuery.data ?? []).map((level) => (
                <option key={level.id} value={level.id}>
                  {toFarsiNumber(String(level.level))}
                  {level.title ? ` — ${level.title}` : ""}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            disabled={saveLinesMutation.isPending || !selectedCompetencyId}
            onClick={() => void saveLinesMutation.mutate()}
            className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
          >
            ذخیره در پیش‌نویس
          </Button>
        </section>
      ) : null}

      {workingProfile && ["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status) ? (
        <section className="rounded-2xl border border-primary/30 bg-primary-light/10 p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            ۴. انتشار انتظار سازمان
          </h2>
          <p className="text-xs leading-5 text-text-secondary">
            بعد از ذخیره شایستگی‌ها می‌توانید نسخه را فعال کنید تا در «پروفایل
            کارمند» دیده شود.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={submitMutation.isPending}
              onClick={() => void submitMutation.mutate()}
              className="h-10 rounded-xl border border-border bg-surface px-4 text-sm"
            >
              ارسال برای تأیید (اختیاری)
            </Button>
            <Button
              type="button"
              disabled={applyMutation.isPending || (linesQuery.data?.length ?? 0) === 0}
              onClick={() => void applyMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              فعال‌سازی نسخه
            </Button>
          </div>
        </section>
      ) : null}

      {actionError ? (
        <p className="text-sm text-danger" role="alert">
          {actionError}
        </p>
      ) : null}
    </div>
  );
}