import * as yup from "yup";

export const employmentTypes = [
  "PERMANENT",
  "CONTRACT",
  "PART_TIME",
  "INTERN",
  "OTHER",
] as const;

export type EmploymentType = (typeof employmentTypes)[number];

export const employmentStatuses = ["ACTIVE", "ON_LEAVE", "TERMINATED"] as const;

export type EmploymentStatus = (typeof employmentStatuses)[number];

export type EmployeeCreateFormValues = {
  person: {
    firstName: string;
    lastName: string;
    fatherName: string;
    nationalCode: string;
    birthDate: string;
    phone: string;
    description: string;
  };
  user: {
    username: string;
    email: string;
    password: string;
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
  organizationAssignment: {
    jobId: string;
    positionId: string;
    workDepartmentId: string;
    startDate: string;
  };
};

const optionalDate = yup
  .string()
  .test("valid-date", "تاریخ را به‌درستی وارد کنید.", (value) => {
    if (!value) {
      return true;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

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

const validNationalCode = (value: string | undefined) => {
  if (!value) {
    return true;
  }

  if (!/^\d{10}$/.test(value) || /^(\d)\1{9}$/.test(value)) {
    return false;
  }

  const digits = [...value].map(Number);
  const sum = digits
    .slice(0, 9)
    .reduce((total, digit, index) => total + digit * (10 - index), 0);
  const remainder = sum % 11;
  const checkDigit = remainder < 2 ? remainder : 11 - remainder;

  return digits[9] === checkDigit;
};

export const employeeCreateSchema = yup
  .object({
    person: yup
      .object({
        firstName: yup
          .string()
          .trim()
          .required("نام الزامی است.")
          .max(100, "نام حداکثر ۱۰۰ نویسه باشد."),
        lastName: yup
          .string()
          .trim()
          .required("نام خانوادگی الزامی است.")
          .max(100, "نام خانوادگی حداکثر ۱۰۰ نویسه باشد."),
        fatherName: yup
          .string()
          .trim()
          .max(100, "نام پدر حداکثر ۱۰۰ نویسه باشد."),
        nationalCode: yup
          .string()
          .trim()
          .test("valid-national-code", "کد ملی معتبر نیست.", validNationalCode),
        birthDate: optionalDate,
        phone: validIranianPhone,
        description: yup.string().trim().max(10000),
      })
      .required(),
    user: yup
      .object({
        username: yup
          .string()
          .trim()
          .required("نام کاربری الزامی است.")
          .min(3, "نام کاربری باید حداقل ۳ نویسه باشد.")
          .max(100, "نام کاربری حداکثر ۱۰۰ نویسه باشد.")
          .matches(
            /^[A-Za-z0-9._-]+$/,
            "نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط باشد.",
          ),
        email: yup
          .string()
          .trim()
          .required("ایمیل الزامی است.")
          .email("ایمیل معتبر نیست.")
          .max(255, "ایمیل حداکثر ۲۵۵ نویسه باشد."),
        password: yup
          .string()
          .required("رمز عبور اولیه الزامی است.")
          .min(5, "رمز عبور باید حداقل ۵ نویسه باشد.")
          .max(72, "رمز عبور حداکثر ۷۲ نویسه باشد.")
          .test(
            "password-byte-length",
            "رمز عبور نباید بیشتر از ۷۲ بایت باشد.",
            (value) => !value || new TextEncoder().encode(value).length <= 72,
          ),
      })
      .required(),
    employee: yup
      .object({
        employeeCode: yup
          .string()
          .trim()
          .max(100, "کد پرسنلی حداکثر ۱۰۰ نویسه باشد."),
        employmentType: yup
          .mixed<EmploymentType | "">()
          .oneOf(["", ...employmentTypes], "نوع استخدام معتبر نیست."),
        employmentStatus: yup
          .mixed<EmploymentStatus | "">()
          .oneOf(["", ...employmentStatuses], "وضعیت اشتغال معتبر نیست."),
        hireDate: optionalDate,
        terminationDate: optionalDate,
        contractStartDate: optionalDate,
        contractEndDate: optionalDate,
        workEmail: yup
          .string()
          .trim()
          .email("ایمیل کاری معتبر نیست.")
          .max(255, "ایمیل کاری حداکثر ۲۵۵ نویسه باشد."),
        workPhone: validIranianPhone,
        description: yup
          .string()
          .trim()
          .max(10000, "توضیحات حداکثر ۱۰۰۰۰ نویسه باشد."),
      })
      .required(),
    organizationAssignment: yup
      .object({
        jobId: yup.string().required("شغل را انتخاب کنید."),
        positionId: yup.string().required("پست سازمانی را انتخاب کنید."),
        workDepartmentId: yup.string().required("واحد سازمانی را انتخاب کنید."),
        startDate: optionalDate.required("تاریخ شروع انتساب الزامی است."),
      })
      .required(),
  })
  .test(
    "hire-date-after-birth",
    "تاریخ استخدام نمی‌تواند قبل از تاریخ تولد باشد.",
    function (values) {
      const birthDate = values?.person?.birthDate;
      const hireDate = values?.employee?.hireDate;

      if (birthDate && hireDate && hireDate < birthDate) {
        return this.createError({
          path: "employee.hireDate",
          message: "تاریخ استخدام نمی‌تواند قبل از تاریخ تولد باشد.",
        });
      }

      const terminationDate = values?.employee?.terminationDate;
      if (hireDate && terminationDate && terminationDate < hireDate) {
        return this.createError({
          path: "employee.terminationDate",
          message: "تاریخ خاتمه همکاری نمی‌تواند قبل از تاریخ استخدام باشد.",
        });
      }

      const contractStartDate = values?.employee?.contractStartDate;
      const contractEndDate = values?.employee?.contractEndDate;
      if (
        contractStartDate &&
        contractEndDate &&
        contractEndDate < contractStartDate
      ) {
        return this.createError({
          path: "employee.contractEndDate",
          message: "تاریخ پایان قرارداد نمی‌تواند قبل از تاریخ شروع باشد.",
        });
      }

      if (
        values?.employee?.employmentStatus === "TERMINATED" &&
        !terminationDate
      ) {
        return this.createError({
          path: "employee.terminationDate",
          message: "برای وضعیت خاتمه همکاری، تاریخ خاتمه را وارد کنید.",
        });
      }

      return true;
    },
  );
