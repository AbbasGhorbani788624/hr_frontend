import { Textarea } from "../ui/Textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { OrgScopeEntitySelect } from "./OrgScopeEntitySelect";
import type { OrgScope } from "./types";

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary";

type OwnerBasicInfoPanelProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

type CompanyProfile = {
  name: string;
  mission: string | null;
  vision: string | null;
  strategicGoals: string | null;
  kpi: string | null;
  description: string | null;
};

type DepartmentDetail = {
  id: string;
  name: string;
  description: string | null;
  mission: string | null;
  process: string | null;
  supplementaryDescription: string | null;
};

type JobDetail = {
  id: string;
  title: string;
  description: string | null;
  purpose: string | null;
  supplementaryDescription: string | null;
};

type PositionDetail = {
  id: string;
  title: string;
  description: string | null;
  supplementaryDescription: string | null;
};

function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block text-sm font-medium text-text-primary">
      {label}
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className={fieldClass}
      />
    </label>
  );
}

export function OwnerBasicInfoPanel({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: OwnerBasicInfoPanelProps) {
  const queryClient = useQueryClient();
  const ownerReady = scope === "COMPANY" || Boolean(entityId);

  const ownerKey = `${scope}:${entityId || companyId}`;
  const [formDraft, setFormDraft] = useState<{
    ownerKey: string;
    values: Record<string, string>;
  }>({ ownerKey: "", values: {} });

  const queryKey = [
    "owner-basic-info",
    companyId,
    scope,
    entityId || companyId,
  ];

  const detailQuery = useQuery({
    queryKey,
    enabled: ownerReady && scope !== "EMPLOYEE",
    queryFn: async () => {
      if (scope === "COMPANY") {
        const res = await api.get<{ success: true; data: CompanyProfile }>(
          "/company/profile",
        );
        return res.data.data;
      }
      if (scope === "DEPARTMENT") {
        const res = await api.get<{ success: true; data: DepartmentDetail }>(
          `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(entityId)}`,
        );
        return res.data.data;
      }
      if (scope === "JOB") {
        const res = await api.get<{ success: true; data: JobDetail }>(
          `/company/jobs/${encodeURIComponent(entityId)}`,
        );
        return res.data.data;
      }
      if (scope === "POSITION") {
        const res = await api.get<{ success: true; data: PositionDetail }>(
          `/company/positions/${encodeURIComponent(entityId)}`,
        );
        return res.data.data;
      }
      return null;
    },
  });

  const baseForm: Record<string, string> = {};
  if (detailQuery.data) {
    for (const [key, value] of Object.entries(
      detailQuery.data as Record<string, unknown>,
    )) {
      if (typeof value === "string" || value == null) baseForm[key] = value ?? "";
    }
  }
  const form = {
    ...baseForm,
    ...(formDraft.ownerKey === ownerKey ? formDraft.values : {}),
  };
  const loadError = detailQuery.error
    ? getApiErrorMessage(detailQuery.error, "دریافت اطلاعات پایه ناموفق بود.")
    : "";

  const saveMutation = useMutation({
    mutationFn: async () => {
      const nullIfEmpty = (value: string) =>
        value.trim() === "" ? null : value.trim();

      if (scope === "COMPANY") {
        await api.patch("/company/profile", {
          mission: nullIfEmpty(form.mission ?? ""),
          vision: nullIfEmpty(form.vision ?? ""),
          strategicGoals: nullIfEmpty(form.strategicGoals ?? ""),
          kpi: nullIfEmpty(form.kpi ?? ""),
          description: nullIfEmpty(form.description ?? ""),
        });
        return;
      }
      if (scope === "DEPARTMENT") {
        await api.patch(
          `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(entityId)}`,
          {
            description: nullIfEmpty(form.description ?? ""),
            mission: nullIfEmpty(form.mission ?? ""),
            process: nullIfEmpty(form.process ?? ""),
            supplementaryDescription: nullIfEmpty(
              form.supplementaryDescription ?? "",
            ),
          },
        );
        return;
      }
      if (scope === "JOB") {
        await api.patch(`/company/jobs/${encodeURIComponent(entityId)}`, {
          description: nullIfEmpty(form.description ?? ""),
          purpose: nullIfEmpty(form.purpose ?? ""),
          supplementaryDescription: nullIfEmpty(
            form.supplementaryDescription ?? "",
          ),
        });
        return;
      }
      if (scope === "POSITION") {
        await api.patch(`/company/positions/${encodeURIComponent(entityId)}`, {
          description: nullIfEmpty(form.description ?? ""),
          supplementaryDescription: nullIfEmpty(
            form.supplementaryDescription ?? "",
          ),
        });
      }
    },
    onSuccess: async () => {
      setFormDraft({ ownerKey, values: {} });
      toast.success("اطلاعات پایه ذخیره شد");
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ذخیره اطلاعات پایه انجام نشد."));
    },
  });

  const setField = (key: string, value: string) => {
    setFormDraft((previous) => ({
      ownerKey,
      values: {
        ...(previous.ownerKey === ownerKey ? previous.values : {}),
        [key]: value,
      },
    }));
  };

  return (
    <div className="space-y-6">
      <OrgScopeEntitySelect
        companyId={companyId}
        companyName={companyName}
        mode="performance"
        scope={scope}
        entityId={entityId}
        onScopeChange={onScopeChange}
        onEntityChange={onEntityChange}
      />

      <p className="text-xs leading-5 text-text-secondary">
        اطلاعات پایه از همین جداول اصلی (شرکت، واحد، پست، شغل) ویرایش می‌شود
      </p>

      {!ownerReady ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-text-secondary">
          برای ویرایش اطلاعات پایه، مالک را انتخاب کنید.
        </p>
      ) : scope === "EMPLOYEE" ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-6 text-sm text-text-secondary">
          اطلاعات پرسنلی و استخدامی کارمند در بخش کارکنان و پروفایل فردی مدیریت
          می‌شود؛ در این هاب فقط اهداف و شایستگی‌های سطح کارمند تعریف می‌شود.
        </p>
      ) : detailQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          در حال بارگذاری…
        </div>
      ) : loadError ? (
        <p className="text-sm text-danger">{loadError}</p>
      ) : (
        <form
          className="space-y-4 rounded-2xl border border-border bg-surface p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void saveMutation.mutateAsync();
          }}
        >
          {scope === "COMPANY" ? (
            <>
              <TextAreaField
                label="ماموریت"
                value={form.mission ?? ""}
                onChange={(value) => setField("mission", value)}
              />
              <TextAreaField
                label="چشم‌انداز"
                value={form.vision ?? ""}
                onChange={(value) => setField("vision", value)}
              />
              <TextAreaField
                label="اهداف راهبردی"
                value={form.strategicGoals ?? ""}
                onChange={(value) => setField("strategicGoals", value)}
              />
              <TextAreaField
                label="شاخص‌های کلیدی (KPI)"
                value={form.kpi ?? ""}
                onChange={(value) => setField("kpi", value)}
              />
              <TextAreaField
                label="توضیحات تکمیلی"
                value={form.description ?? ""}
                onChange={(value) => setField("description", value)}
              />
            </>
          ) : null}

          {scope === "DEPARTMENT" ? (
            <>
              <p className="text-sm font-bold text-text-primary">{form.name}</p>
              <TextAreaField
                label="شرح واحد"
                value={form.description ?? ""}
                onChange={(value) => setField("description", value)}
              />
              <TextAreaField
                label="ماموریت واحد"
                value={form.mission ?? ""}
                onChange={(value) => setField("mission", value)}
              />
              <TextAreaField
                label="فرایندها"
                value={form.process ?? ""}
                onChange={(value) => setField("process", value)}
              />
              <TextAreaField
                label="توضیحات تکمیلی"
                value={form.supplementaryDescription ?? ""}
                onChange={(value) =>
                  setField("supplementaryDescription", value)
                }
              />
            </>
          ) : null}

          {scope === "JOB" ? (
            <>
              <p className="text-sm font-bold text-text-primary">
                {form.title}
              </p>
              <TextAreaField
                label="شرح شغل"
                value={form.description ?? ""}
                onChange={(value) => setField("description", value)}
              />
              <TextAreaField
                label="هدف شغل"
                value={form.purpose ?? ""}
                onChange={(value) => setField("purpose", value)}
              />
              <TextAreaField
                label="توضیحات تکمیلی"
                value={form.supplementaryDescription ?? ""}
                onChange={(value) =>
                  setField("supplementaryDescription", value)
                }
              />
            </>
          ) : null}

          {scope === "POSITION" ? (
            <>
              <p className="text-sm font-bold text-text-primary">
                {form.title}
              </p>
              <TextAreaField
                label="شرح پست"
                value={form.description ?? ""}
                onChange={(value) => setField("description", value)}
              />
              <TextAreaField
                label="توضیحات تکمیلی"
                value={form.supplementaryDescription ?? ""}
                onChange={(value) =>
                  setField("supplementaryDescription", value)
                }
              />
            </>
          ) : null}

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              ذخیره اطلاعات پایه
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
