import { Input } from "../ui/Input";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Save, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import * as yup from "yup";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { EmployeeFormFields } from "./EmployeeFormFields";
import {
  employeeEditSchema,
  type EmployeeEditFormValues,
} from "./employeeEditSchema";
import type {
  EmployeeCreateFormValues,
  EmploymentStatus,
  EmploymentType,
} from "./employeeCreateSchema";

type EmployeeDetail = {
  id: string;
  employeeCode: string | null;
  employmentType: EmploymentType | null;
  employmentStatus: EmploymentStatus;
  hireDate: string | null;
  terminationDate: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
  workEmail: string | null;
  workPhone: string | null;
  description: string | null;
  person: {
    firstName: string;
    lastName: string;
    fatherName: string | null;
    nationalCode: string | null;
    birthDate: string | null;
    phone: string | null;
    description: string | null;
    user: {
      email: string;
      isActive: boolean;
      username: string;
    };
  };
};

function toFormValues(data: EmployeeDetail): EmployeeEditFormValues {
  return {
    person: {
      firstName: data.person.firstName,
      lastName: data.person.lastName,
      fatherName: data.person.fatherName ?? "",
      nationalCode: data.person.nationalCode ?? "",
      birthDate: data.person.birthDate ?? "",
      phone: data.person.phone ?? "",
      description: data.person.description ?? "",
    },
    employee: {
      employeeCode: data.employeeCode ?? "",
      employmentType: data.employmentType ?? "",
      employmentStatus: data.employmentStatus,
      hireDate: data.hireDate ?? "",
      terminationDate: data.terminationDate ?? "",
      contractStartDate: data.contractStartDate ?? "",
      contractEndDate: data.contractEndDate ?? "",
      workEmail: data.workEmail ?? "",
      workPhone: data.workPhone ?? "",
    },
    user: {
      email: data.person.user.email,
      isActive: data.person.user.isActive,
    },
  };
}

function toPatchBody(values: EmployeeEditFormValues) {
  const opt = (v: string) => v.trim() || null;
  return {
    person: {
      firstName: values.person.firstName.trim(),
      lastName: values.person.lastName.trim(),
      fatherName: opt(values.person.fatherName),
      nationalCode: opt(values.person.nationalCode),
      birthDate: opt(values.person.birthDate),
      phone: opt(values.person.phone),
      description: opt(values.person.description),
    },
    employee: {
      employeeCode: opt(values.employee.employeeCode),
      employmentType: values.employee.employmentType || undefined,
      employmentStatus: values.employee.employmentStatus || undefined,
      hireDate: opt(values.employee.hireDate),
      terminationDate: opt(values.employee.terminationDate),
      contractStartDate: opt(values.employee.contractStartDate),
      contractEndDate: opt(values.employee.contractEndDate),
      workEmail: opt(values.employee.workEmail),
      workPhone: opt(values.employee.workPhone),
    },
    user: {
      email: values.user.email.trim(),
      isActive: values.user.isActive,
    },
  };
}

export function AdminEmployeeProfilePanel({
  companyId,
  employeeId,
}: {
  companyId: string;
  employeeId: string;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<EmployeeEditFormValues | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["company", companyId, "employee", employeeId, "detail"],
    queryFn: async () =>
      (
        await api.get<{ success: true; data: EmployeeDetail }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}`,
        )
      ).data.data,
  });

  useEffect(() => {
    if (detailQuery.data) {
      setValues(toFormValues(detailQuery.data));
    }
  }, [detailQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!values) return;
      await employeeEditSchema.validate(values, { abortEarly: false });
      await api.patch(
        `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}`,
        toPatchBody(values),
      );
    },
    onSuccess: async () => {
      toast.success("مشخصات کارمند ذخیره شد.");
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "employee", employeeId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "employees"],
      });
    },
    onError: (error) => {
      if (error instanceof yup.ValidationError) {
        const next: Record<string, string> = {};
        for (const item of error.inner) {
          if (item.path && !next[item.path]) next[item.path] = item.message;
        }
        setFieldErrors(next);
        return;
      }
      setRequestError(getApiErrorMessage(error, "ذخیره انجام نشد."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(
        `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}`,
      );
    },
    onSuccess: async () => {
      toast.success("کاربر غیرفعال شد؛ سوابق در سیستم باقی می‌ماند.");
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "employees"],
      });
      navigate("/people");
    },
    onError: (error) => {
      setRequestError(
        getApiErrorMessage(error, "غیرفعال‌سازی کاربر انجام نشد."),
      );
    },
  });

  const formValues: EmployeeCreateFormValues | null = values
    ? {
        person: values.person,
        user: {
          username: detailQuery.data?.person.user.username ?? "",
          email: values.user.email,
          password: "",
        },
        employee: { ...values.employee, description: "" },
        organizationAssignment: {
          jobId: "",
          positionId: "",
          workDepartmentId: "",
          startDate: "",
        },
      }
    : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError("");
    void saveMutation.mutate();
  };

  if (detailQuery.isLoading || !values || !formValues) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری مشخصات…
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
        {getApiErrorMessage(detailQuery.error, "دریافت اطلاعات کارمند ناموفق بود.")}
      </p>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-text-primary">مشخصات و حساب کاربری</h2>
          <p className="mt-1 text-xs text-text-secondary">
            نام کاربری:{" "}
            <bdi>{detailQuery.data?.person.user.username}</bdi>
            {" — "}
            وضعیت ورود:{" "}
            {values.user.isActive ? "فعال" : "غیرفعال"}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="h-9 gap-1 rounded-lg border border-danger/40 px-3 text-xs text-danger hover:bg-danger/10"
        >
          <Trash2 className="size-4" />
          غیرفعال‌سازی کاربر
        </Button>
      </div>

      {requestError ? (
        <p className="text-sm text-danger" role="alert">
          {requestError}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <label className="flex items-center gap-2 text-sm">
          <Input
            type="checkbox"
            checked={values.user.isActive}
            onChange={(e) =>
              setValues((v) =>
                v ? { ...v, user: { ...v.user, isActive: e.target.checked } } : v,
              )
            }
          />
          امکان ورود به سیستم (حساب فعال)
        </label>

        <EmployeeFormFields
          values={formValues}
          errors={fieldErrors}
          hideUserCredentials
          onPersonChange={(field, value) =>
            setValues((v) =>
              v ? { ...v, person: { ...v.person, [field]: value } } : v,
            )
          }
          onUserChange={(field, value) => {
            if (field === "email") {
              setValues((v) =>
                v ? { ...v, user: { ...v.user, email: value } } : v,
              );
            }
          }}
          onEmployeeChange={(field, value) =>
            setValues((v) =>
              v ? { ...v, employee: { ...v.employee, [field]: value } } : v,
            )
          }
        />

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saveMutation.isPending}
            className="h-10 gap-2 rounded-xl bg-primary px-4 text-sm text-white"
          >
            {saveMutation.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            ذخیره تغییرات
          </Button>
        </div>
      </form>

      <Modal
        isOpen={deleteOpen}
        title="غیرفعال‌سازی کاربر"
        description="این عمل سوابق ارزیابی و انتساب‌ها را پاک نمی‌کند."
        onClose={() => !deleteMutation.isPending && setDeleteOpen(false)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setDeleteOpen(false)}
              disabled={deleteMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => void deleteMutation.mutate()}
              className="h-10 rounded-xl bg-danger px-4 text-sm text-white"
            >
              {deleteMutation.isPending ? "در حال انجام…" : "تأیید غیرفعال‌سازی"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          دسترسی ورود قطع می‌شود و وضعیت اشتغال به «خاتمه همکاری» تغییر می‌کند.
          برای حذف فیزیکی رکوردها با پشتیبانی هماهنگ کنید.
        </p>
      </Modal>
    </div>
  );
}