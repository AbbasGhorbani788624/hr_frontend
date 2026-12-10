import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { toast } from "sonner";
import { LoaderCircle, UserPlus } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { EmployeeFormFields } from "./EmployeeFormFields";
import { EmployeeOrganizationAssignmentFields } from "./EmployeeOrganizationAssignmentFields";
import {
  employeeCreateSchema,
  type EmployeeCreateFormValues,
  type EmploymentStatus,
  type EmploymentType,
} from "./employeeCreateSchema";

type FieldErrors = Record<string, string | undefined>;

type EmployeeCreateResponse = {
  success: true;
  message: string;
  data: {
    employee: {
      id: string;
      employeeCode: string | null;
      employmentType: EmploymentType | null;
      employmentStatus: EmploymentStatus;
      hireDate: string | null;
      terminationDate: string | null;
      contractStartDate: string | null;
      contractEndDate: string | null;
    };
    user: {
      id: string;
      username: string;
      email: string;
    };
    person: {
      id: string;
      firstName: string;
      lastName: string;
      phone: string | null;
    };
  };
};

const emptyValues: EmployeeCreateFormValues = {
  person: {
    firstName: "",
    lastName: "",
    fatherName: "",
    nationalCode: "",
    birthDate: "",
    phone: "",
  },
  user: {
    username: "",
    email: "",
    password: "",
  },
  employee: {
    employeeCode: "",
    employmentType: "",
    employmentStatus: "",
    hireDate: "",
    terminationDate: "",
    contractStartDate: "",
    contractEndDate: "",
    workEmail: "",
    workPhone: "",
    description: "",
  },
  organizationAssignment: {
    jobId: "",
    positionId: "",
    workDepartmentId: "",
    startDate: new Date().toISOString().slice(0, 10),
  },
};

function optionalValue(value: string) {
  const trimmed = value.trim();
  return trimmed || undefined;
}

function toRequestBody(values: EmployeeCreateFormValues) {
  const person = {
    firstName: values.person.firstName.trim(),
    lastName: values.person.lastName.trim(),
    fatherName: optionalValue(values.person.fatherName),
    nationalCode: optionalValue(values.person.nationalCode),
    birthDate: optionalValue(values.person.birthDate),
    phone: optionalValue(values.person.phone),
  };
  const user = {
    username: values.user.username.trim(),
    email: values.user.email.trim(),
    password: values.user.password,
  };
  const employee = {
    employeeCode: optionalValue(values.employee.employeeCode),
    employmentType: values.employee.employmentType || undefined,
    employmentStatus: values.employee.employmentStatus || undefined,
    hireDate: optionalValue(values.employee.hireDate),
    terminationDate: optionalValue(values.employee.terminationDate),
    contractStartDate: optionalValue(values.employee.contractStartDate),
    contractEndDate: optionalValue(values.employee.contractEndDate),
    workEmail: optionalValue(values.employee.workEmail),
    workPhone: optionalValue(values.employee.workPhone),
    description: optionalValue(values.employee.description),
  };

  return {
    person,
    user,
    employee,
    organizationAssignment: {
      jobId: values.organizationAssignment.jobId,
      positionId: values.organizationAssignment.positionId,
      workDepartmentId: values.organizationAssignment.workDepartmentId,
      startDate: values.organizationAssignment.startDate,
    },
  };
}

export function EmployeeCreateForm({
  companyId,
  companyName,
}: {
  companyId: string;
  companyName: string;
}) {
  const [values, setValues] = useState(emptyValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updatePerson = (
    field: keyof EmployeeCreateFormValues["person"],
    value: string,
  ) => {
    setValues((current) => ({
      ...current,
      person: { ...current.person, [field]: value },
    }));
    setFieldErrors((current) => ({
      ...current,
      [`person.${field}`]: undefined,
      ...(field === "birthDate" ? { "employee.hireDate": undefined } : {}),
    }));
    setRequestError("");
  };

  const updateUser = (
    field: keyof EmployeeCreateFormValues["user"],
    value: string,
  ) => {
    setValues((current) => ({
      ...current,
      user: { ...current.user, [field]: value },
    }));
    setFieldErrors((current) => ({ ...current, [`user.${field}`]: undefined }));
    setRequestError("");
  };

  const updateOrganizationAssignment = (
    field: keyof EmployeeCreateFormValues["organizationAssignment"],
    value: string,
  ) => {
    setValues((current) => ({
      ...current,
      organizationAssignment: {
        ...current.organizationAssignment,
        [field]: value,
      },
    }));
    setFieldErrors((current) => ({
      ...current,
      [`organizationAssignment.${field}`]: undefined,
    }));
    setRequestError("");
  };

  const updateEmployee = (
    field: keyof EmployeeCreateFormValues["employee"],
    value: string,
  ) => {
    setValues((current) => {
      const employee = { ...current.employee, [field]: value };
      const organizationAssignment = { ...current.organizationAssignment };
      if (field === "hireDate" && value) {
        organizationAssignment.startDate = value;
      }
      return { ...current, employee, organizationAssignment };
    });
    setFieldErrors((current) => ({
      ...current,
      [`employee.${field}`]: undefined,
      ...(field === "hireDate"
        ? { "employee.terminationDate": undefined }
        : {}),
      ...(field === "contractStartDate"
        ? { "employee.contractEndDate": undefined }
        : {}),
      ...(field === "employmentStatus"
        ? { "employee.terminationDate": undefined }
        : {}),
    }));
    setRequestError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError("");
    setIsSubmitting(true);

    try {
      await employeeCreateSchema.validate(values, { abortEarly: false });
      const { data } = await api.post<EmployeeCreateResponse>(
        `/companies/${encodeURIComponent(companyId)}/employees`,
        toRequestBody(values),
      );
      toast.success("کارمند با موفقیت ایجاد شد.", {
        description: `${data.data.person.firstName} ${data.data.person.lastName} — نام کاربری: ${data.data.user.username}`,
      });
      setValues(emptyValues);
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FieldErrors = {};
        for (const validationError of error.inner) {
          if (validationError.path && !nextErrors[validationError.path]) {
            nextErrors[validationError.path] = validationError.message;
          }
        }
        setFieldErrors(nextErrors);
      } else {
        setRequestError(
          getApiErrorMessage(error, "ایجاد حساب کارمند انجام نشد."),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-5" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">مدیریت کاربران</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          افزودن کاربر
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          برای شرکت «{companyName}» اطلاعات فردی و حساب کاربری را ثبت کنید.
        </p>
      </header>

      {requestError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {requestError}
        </p>
      )}

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <EmployeeOrganizationAssignmentFields
          companyId={companyId}
          values={values.organizationAssignment}
          errors={fieldErrors}
          onChange={updateOrganizationAssignment}
        />
        <EmployeeFormFields
          values={values}
          errors={fieldErrors}
          onPersonChange={updatePerson}
          onUserChange={updateUser}
          onEmployeeChange={updateEmployee}
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 min-w-40 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? "در حال ایجاد..." : "افزودن کاربر"}
          </Button>
        </div>
      </form>
    </section>
  );
}
