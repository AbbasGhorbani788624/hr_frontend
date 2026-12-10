import * as yup from "yup";
import {
  employmentStatuses,
  employmentTypes,
  type EmploymentStatus,
  type EmploymentType,
} from "./employeeCreateSchema";

export type EmployeeEditFormValues = {
  person: {
    firstName: string;
    lastName: string;
    fatherName: string;
    nationalCode: string;
    birthDate: string;
    phone: string;
  };
  employee: {
    employeeCode: string;
    employmentType: EmploymentType | "";
    employmentStatus: EmploymentStatus | "";
    hireDate: string;
    terminationDate: string;
    contractStartDate: string;
    contractEndDate: string;
    workEmail: string;
    workPhone: string;
    description: string;
  };
  user: {
    email: string;
    isActive: boolean;
  };
};

const optionalDate = yup
  .string()
  .test("valid-date", "تاریخ را به‌درستی وارد کنید.", (value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  });

const validIranianPhone = yup
  .string()
  .trim()
  .matches(/^09\d{9}$/, {
    message: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.",
    excludeEmptyString: true,
  });

export const employeeEditSchema = yup.object({
  person: yup.object({
    firstName: yup.string().trim().required("نام الزامی است."),
    lastName: yup.string().trim().required("نام خانوادگی الزامی است."),
    fatherName: yup.string().trim().max(100),
    nationalCode: yup.string().trim().max(10),
    birthDate: optionalDate,
    phone: validIranianPhone,
  }),
  employee: yup.object({
    employeeCode: yup.string().trim().max(100),
    employmentType: yup
      .mixed<EmploymentType | "">()
      .oneOf(["", ...employmentTypes]),
    employmentStatus: yup
      .mixed<EmploymentStatus | "">()
      .oneOf(["", ...employmentStatuses]),
    hireDate: optionalDate,
    terminationDate: optionalDate,
    contractStartDate: optionalDate,
    contractEndDate: optionalDate,
    workEmail: yup.string().trim().email("ایمیل کاری معتبر نیست.").max(255),
    workPhone: validIranianPhone,
    description: yup.string().trim().max(10000),
  }),
  user: yup.object({
    email: yup.string().trim().required("ایمیل الزامی است.").email(),
    isActive: yup.boolean().required(),
  }),
});