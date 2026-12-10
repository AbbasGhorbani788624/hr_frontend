import { useState, type FormEvent } from "react";
import { LoaderCircle, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../auth/auth-context";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { api, getApiErrorMessage } from "../lib/api";

type SuperAdminProfileResponse = {
  success: true;
  data: {
    user: {
      username: string;
      email: string;
      person: {
        firstName: string;
        lastName: string;
      };
    };
  };
};

function ProfileInput({
  id,
  label,
  value,
  onChange,
  type = "text",
  required = true,
  minLength,
  maxLength,
  pattern,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  autoComplete?: string;
}) {
  return (
    <label htmlFor={id} className="block space-y-1.5">
      <span className="text-sm font-medium text-text-primary">{label}</span>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        autoComplete={autoComplete}
        className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

export function SuperAdminProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.person?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.person?.lastName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileError, setProfileError] = useState("");
  const [username, setUsername] = useState(user?.username ?? "");
  const [usernamePassword, setUsernamePassword] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const emailChanged = email.trim().toLowerCase() !== user?.email;

  const updateProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError("");
    setSavingProfile(true);
    try {
      await api.patch<SuperAdminProfileResponse>("/auth/me/profile", {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        ...(emailChanged ? { currentPassword: profilePassword } : {}),
      });
      await refreshUser();
      setProfilePassword("");
      toast.success("اطلاعات پروفایل به‌روزرسانی شد.");
    } catch (error) {
      setProfileError(
        getApiErrorMessage(error, "به‌روزرسانی پروفایل انجام نشد."),
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const updateUsername = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUsernameError("");
    setSavingUsername(true);
    try {
      await api.patch("/auth/me/username", {
        username: username.trim(),
        currentPassword: usernamePassword,
      });
      await refreshUser();
      setUsernamePassword("");
      toast.success("نام کاربری به‌روزرسانی شد.");
    } catch (error) {
      setUsernameError(
        getApiErrorMessage(error, "تغییر نام کاربری انجام نشد."),
      );
    } finally {
      setSavingUsername(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("تکرار گذرواژه با گذرواژهٔ جدید یکسان نیست.");
      return;
    }

    setSavingPassword(true);
    try {
      await api.post("/auth/me/password", {
        currentPassword,
        newPassword,
      });
      toast.success("گذرواژه تغییر کرد؛ لطفاً دوباره وارد شوید.");
      await logout();
    } catch (error) {
      setPasswordError(
        getApiErrorMessage(error, "تغییر گذرواژه انجام نشد."),
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-primary">
              حساب Super Admin
            </p>
            <h1 className="mt-1 text-xl font-bold text-text-primary">
              تنظیمات حساب
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          نام و نام خانوادگی، ایمیل و اطلاعات ورود حساب خود را مدیریت کنید.
        </p>
      </header>

      <form
        onSubmit={(event) => void updateProfile(event)}
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div>
          <h2 className="font-bold text-text-primary">اطلاعات پروفایل</h2>
          <p className="mt-1 text-sm text-text-secondary">
            اطلاعات هویتی و ایمیل حساب.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ProfileInput
            id="super-admin-first-name"
            label="نام"
            value={firstName}
            onChange={setFirstName}
            maxLength={100}
            autoComplete="given-name"
          />
          <ProfileInput
            id="super-admin-last-name"
            label="نام خانوادگی"
            value={lastName}
            onChange={setLastName}
            maxLength={100}
            autoComplete="family-name"
          />
          <ProfileInput
            id="super-admin-email"
            label="ایمیل"
            type="email"
            value={email}
            onChange={setEmail}
            maxLength={255}
            autoComplete="email"
          />
          {emailChanged && (
            <ProfileInput
              id="super-admin-email-password"
              label="گذرواژهٔ فعلی برای تأیید ایمیل"
              type="password"
              value={profilePassword}
              onChange={setProfilePassword}
              minLength={5}
              maxLength={72}
              autoComplete="current-password"
            />
          )}
        </div>
        {profileError && (
          <p className="text-sm leading-6 text-danger" role="alert">
            {profileError}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={savingProfile}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
          >
            {savingProfile && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            )}
            ذخیره اطلاعات
          </Button>
        </div>
      </form>

      <form
        onSubmit={(event) => void updateUsername(event)}
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div>
          <h2 className="font-bold text-text-primary">نام کاربری</h2>
          <p className="mt-1 text-sm text-text-secondary">
            این نام برای ورود به سامانه استفاده می‌شود.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ProfileInput
            id="super-admin-username"
            label="نام کاربری"
            value={username}
            onChange={setUsername}
            minLength={3}
            maxLength={100}
            pattern="[A-Za-z0-9._-]+"
            autoComplete="username"
          />
          <ProfileInput
            id="super-admin-username-password"
            label="گذرواژهٔ فعلی"
            type="password"
            value={usernamePassword}
            onChange={setUsernamePassword}
            minLength={5}
            maxLength={72}
            autoComplete="current-password"
          />
        </div>
        {usernameError && (
          <p className="text-sm leading-6 text-danger" role="alert">
            {usernameError}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={savingUsername}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary hover:bg-background disabled:opacity-50"
          >
            {savingUsername && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            )}
            ذخیره نام کاربری
          </Button>
        </div>
      </form>

      <form
        onSubmit={(event) => void updatePassword(event)}
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div>
          <h2 className="font-bold text-text-primary">تغییر گذرواژه</h2>
          <p className="mt-1 text-sm text-text-secondary">
            پس از تغییر گذرواژه، نشست فعلی بسته می‌شود و باید دوباره وارد شوید.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ProfileInput
            id="super-admin-current-password"
            label="گذرواژهٔ فعلی"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
            minLength={5}
            maxLength={20}
            autoComplete="current-password"
          />
          <span className="hidden sm:block" />
          <ProfileInput
            id="super-admin-new-password"
            label="گذرواژهٔ جدید"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            minLength={5}
            maxLength={20}
            autoComplete="new-password"
          />
          <ProfileInput
            id="super-admin-confirm-password"
            label="تکرار گذرواژهٔ جدید"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            minLength={5}
            maxLength={20}
            autoComplete="new-password"
          />
        </div>
        {passwordError && (
          <p className="text-sm leading-6 text-danger" role="alert">
            {passwordError}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={savingPassword}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary hover:bg-background disabled:opacity-50"
          >
            {savingPassword && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            )}
            تغییر گذرواژه
          </Button>
        </div>
      </form>
    </section>
  );
}
