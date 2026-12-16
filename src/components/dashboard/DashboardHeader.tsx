import { Input } from "../ui/Input";
import {
  AtSign,
  Bell,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuth } from "../../auth/auth-context";
import { hasEmployeeProfile } from "../../auth/authEmployee";
import { api, getApiErrorMessage } from "../../lib/api";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

type AccountView = "overview" | "username" | "password";

type ChangeUsernameResponse = {
  success: true;
  data: {
    user: {
      username: string;
    };
  };
};

function AccountValue({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof UserRound;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-light/70 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-text-primary">
          {value}
        </p>
      </div>
    </div>
  );
}

export function DashboardHeader() {
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountView, setAccountView] = useState<AccountView>("overview");
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isUpdatingAccount, setIsUpdatingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [username, setUsername] = useState("");
  const [usernameCurrentPassword, setUsernameCurrentPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const { user, logout, refreshUser, hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);
  const [isDarkMode, setIsDarkMode] = useState(
    () => window.localStorage.getItem("theme") === "dark",
  );

  const displayName = user?.person
    ? `${user.person.firstName ?? ""} ${user.person.lastName ?? ""}`.trim() ||
      user.username
    : (user?.username ?? "کاربر");
  const avatarText = Array.from(displayName)[0] ?? "ک";
  const memberships =
    user?.companyRoles.map(({ company, role }) =>
      company ? `${role.name} · ${company.name}` : role.name,
    ) ?? [];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    window.localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  const openAccountModal = () => {
    setIsAccountMenuOpen(false);
    setAccountView("overview");
    setAccountError("");
    setUsername(user?.username ?? "");
    setUsernameCurrentPassword("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setIsPasswordVisible(false);
    setIsAccountModalOpen(true);
  };

  const closeAccountModal = () => {
    if (isUpdatingAccount) return;
    setIsAccountModalOpen(false);
    setAccountError("");
  };

  const changeAccountUsername = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");
    setIsUpdatingAccount(true);

    try {
      await api.patch<ChangeUsernameResponse>("/auth/me/username", {
        username: username.trim(),
        currentPassword: usernameCurrentPassword,
      });
      await refreshUser();
      toast.success("نام کاربری با موفقیت تغییر کرد.");
      setUsernameCurrentPassword("");
      setAccountView("overview");
    } catch (error) {
      setAccountError(getApiErrorMessage(error, "تغییر نام کاربری انجام نشد."));
    } finally {
      setIsUpdatingAccount(false);
    }
  };

  const changeAccountPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");

    if (newPassword !== confirmPassword) {
      setAccountError("تکرار گذرواژه با گذرواژهٔ جدید یکسان نیست.");
      return;
    }

    setIsUpdatingAccount(true);
    try {
      await api.post("/auth/me/password", {
        currentPassword,
        newPassword,
      });
      toast.success("گذرواژه تغییر کرد؛ برای ادامه دوباره وارد شوید.");
      setIsAccountModalOpen(false);
      await logout();
    } catch (error) {
      setAccountError(getApiErrorMessage(error, "تغییر گذرواژه انجام نشد."));
    } finally {
      setIsUpdatingAccount(false);
    }
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    setIsLogoutModalOpen(false);
    setIsLoggingOut(false);
  };

  const accountModalTitle =
    accountView === "username"
      ? "تغییر نام کاربری"
      : accountView === "password"
        ? "تغییر گذرواژه"
        : "حساب کاربری";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex h-[4.5rem] items-center justify-between border-b border-border bg-surface px-4 shadow-sm sm:px-6">
        <div className="flex-1" />
        <div className="absolute right-[calc(var(--dashboard-sidebar-width)_+_0.5rem)] transition-[right] duration-200 ease-out">
          <Button
            type="button"
            onClick={() => setIsDarkMode((isDark) => !isDark)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border text-text-secondary transition-colors hover:bg-primary-light hover:text-primary"
            aria-label={
              isDarkMode ? "فعال کردن حالت روشن" : "فعال کردن حالت تاریک"
            }
            aria-pressed={isDarkMode}
          >
            {isDarkMode ? (
              <Sun className="size-5" aria-hidden="true" />
            ) : (
              <Moon className="size-5" aria-hidden="true" />
            )}
          </Button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3" dir="ltr">
          <div className="relative" dir="rtl">
            <Button
              type="button"
              onClick={() => setIsAccountMenuOpen((isOpen) => !isOpen)}
              className="flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-background"
              aria-expanded={isAccountMenuOpen}
              aria-haspopup="menu"
              aria-label="منوی حساب کاربری"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
                {avatarText}
              </span>
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-semibold text-text-primary">
                  {displayName}
                </span>
                <span className="block text-xs text-text-secondary">
                  {isSuperAdmin
                    ? "مدیر ارشد سامانه"
                    : (user?.companyRoles[0]?.role.name ?? "کاربر")}
                </span>
              </span>
              <ChevronDown
                className={`hidden size-4 text-text-secondary transition-transform sm:block ${
                  isAccountMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </Button>

            {isAccountMenuOpen && (
              <div
                role="menu"
                aria-label="منوی حساب"
                className="absolute left-0 top-[calc(100%+0.5rem)] w-60 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-xl"
              >
                <Button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsAccountMenuOpen(false);
                    if (isSuperAdmin) {
                      navigate("/admin/profile");
                    } else {
                      openAccountModal();
                    }
                  }}
                  className="mt-1 flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-right text-sm font-medium text-text-primary transition-colors hover:bg-primary-light"
                >
                  <UserRound
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  حساب کاربری
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setIsAccountMenuOpen(false);
                    setIsLogoutModalOpen(true);
                  }}
                  role="menuitem"
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-right text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  خروج از حساب
                </Button>
              </div>
            )}
          </div>

          <Button
            type="button"
            className="relative flex size-10 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            aria-label="اعلان‌ها"
          >
            <Bell className="size-5" aria-hidden="true" />
            <span className="absolute right-2 top-2 size-2 rounded-full bg-danger ring-2 ring-surface" />
          </Button>
        </div>
      </header>

      <Modal
        isOpen={isAccountModalOpen}
        title={accountModalTitle}
        description={
          accountView === "overview"
            ? "اطلاعات و تنظیمات ورود حساب خود را مدیریت کنید."
            : "برای تأیید تغییر، گذرواژهٔ فعلی حساب را وارد کنید."
        }
        onClose={closeAccountModal}
        closeDisabled={isUpdatingAccount}
      >
        {accountView === "overview" ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-2xl bg-primary-light/40 p-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
                {avatarText}
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-text-primary">
                  {displayName}
                </h3>
                <p className="mt-1 truncate text-sm text-text-secondary">
                  نام کاربری: <bdi>{user?.username}</bdi>
                </p>
              </div>
              <span className="mr-auto flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                <Check className="size-5" aria-hidden="true" />
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <AccountValue
                label="نام و نام خانوادگی"
                value={displayName}
                icon={UserRound}
              />
              <AccountValue
                label="ایمیل"
                value={user?.email ?? "ثبت نشده"}
                icon={AtSign}
              />
              <AccountValue
                label="نقش‌ها"
                value={memberships.join("، ") || "کاربر"}
                icon={ShieldCheck}
              />
              <AccountValue
                label="وضعیت حساب"
                value={user?.isActive ? "فعال" : "غیرفعال"}
                icon={Check}
              />
            </div>
            <div className="flex flex-col gap-2">
              {hasEmployeeProfile(user) ? (
                <Link
                  to="/profile"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  پروفایل من
                </Link>
              ) : null}
              {isSuperAdmin ? (
                <Link
                  to="/admin/profile"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  تنظیمات حساب پلتفرم
                </Link>
              ) : null}
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-text-primary">
                امنیت حساب
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  onClick={() => {
                    setAccountError("");
                    setAccountView("username");
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-right transition-colors hover:border-primary/40 hover:bg-primary-light/20"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-light text-primary">
                    <AtSign className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-text-primary">
                      تغییر نام کاربری
                    </span>
                    <span className="mt-1 block text-xs text-text-secondary">
                      نام ورود به سامانه
                    </span>
                  </span>
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setAccountError("");
                    setAccountView("password");
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-right transition-colors hover:border-primary/40 hover:bg-primary-light/20"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <KeyRound className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-text-primary">
                      تغییر گذرواژه
                    </span>
                    <span className="mt-1 block text-xs text-text-secondary">
                      به‌روزرسانی روش ورود
                    </span>
                  </span>
                </Button>
              </div>
            </div>
          </div>
        ) : accountView === "username" ? (
          <form
            className="space-y-4"
            onSubmit={(event) => void changeAccountUsername(event)}
          >
            <label className="block text-sm font-medium text-text-primary">
              نام کاربری جدید
              <Input
                autoComplete="username"
                dir="ltr"
                minLength={3}
                maxLength={100}
                pattern="[A-Za-z0-9._-]+"
                required
                value={username}
                onChange={(event) => setUsername(event.currentTarget.value)}
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-left text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <span className="mt-1 block text-xs font-normal text-text-secondary">
                ۳ تا ۱۰۰ نویسه؛ فقط حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط.
              </span>
            </label>
            <label className="block text-sm font-medium text-text-primary">
              گذرواژهٔ فعلی
              <Input
                type={isPasswordVisible ? "text" : "password"}
                autoComplete="current-password"
                minLength={5}
                maxLength={72}
                required
                value={usernameCurrentPassword}
                onChange={(event) =>
                  setUsernameCurrentPassword(event.currentTarget.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
            {accountError && (
              <p className="text-sm leading-6 text-danger" role="alert">
                {accountError}
              </p>
            )}
            <AccountFormActions
              isSaving={isUpdatingAccount}
              onCancel={() => {
                setAccountView("overview");
                setAccountError("");
              }}
            />
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => void changeAccountPassword(event)}
          >
            <PasswordField
              label="گذرواژهٔ فعلی"
              value={currentPassword}
              onChange={setCurrentPassword}
              visible={isPasswordVisible}
              autoComplete="current-password"
            />
            <PasswordField
              label="گذرواژهٔ جدید"
              value={newPassword}
              onChange={setNewPassword}
              visible={isPasswordVisible}
              autoComplete="new-password"
            />
            <PasswordField
              label="تکرار گذرواژهٔ جدید"
              value={confirmPassword}
              onChange={setConfirmPassword}
              visible={isPasswordVisible}
              autoComplete="new-password"
            />
            <Button
              type="button"
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-primary hover:underline"
            >
              {isPasswordVisible ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
              {isPasswordVisible ? "پنهان کردن گذرواژه‌ها" : "نمایش گذرواژه‌ها"}
            </Button>
            <p className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
              پس از تغییر گذرواژه، نشست فعلی بسته می‌شود و باید دوباره وارد
              شوید.
            </p>
            {accountError && (
              <p className="text-sm leading-6 text-danger" role="alert">
                {accountError}
              </p>
            )}
            <AccountFormActions
              isSaving={isUpdatingAccount}
              onCancel={() => {
                setAccountView("overview");
                setAccountError("");
              }}
            />
          </form>
        )}
      </Modal>

      <Modal
        isOpen={isLogoutModalOpen}
        title="خروج از حساب"
        description="آیا مطمئن هستید که می‌خواهید از حساب خود خارج شوید؟"
        onClose={() => setIsLogoutModalOpen(false)}
        closeDisabled={isLoggingOut}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsLogoutModalOpen(false)}
              disabled={isLoggingOut}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void confirmLogout()}
              disabled={isLoggingOut}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {isLoggingOut ? "در حال خروج..." : "خروج از حساب"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          نشست کاربری شما پاک می‌شود و برای ادامه باید دوباره وارد شوید.
        </p>
      </Modal>
    </>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  visible,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  autoComplete: "current-password" | "new-password";
}) {
  return (
    <label className="block text-sm font-medium text-text-primary">
      {label}
      <Input
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        minLength={5}
        maxLength={20}
        required
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      {autoComplete === "new-password" && (
        <span className="mt-1 block text-xs font-normal text-text-secondary">
          گذرواژه باید بین ۵ تا ۲۰ نویسه باشد.
        </span>
      )}
    </label>
  );
}

function AccountFormActions({
  isSaving,
  onCancel,
}: {
  isSaving: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-border pt-4">
      <Button
        type="button"
        onClick={onCancel}
        disabled={isSaving}
        className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
      >
        انصراف
      </Button>
      <Button
        type="submit"
        disabled={isSaving}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
      >
        {isSaving ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Check className="size-4" aria-hidden="true" />
        )}
        {isSaving ? "در حال ذخیره..." : "ذخیره تغییر"}
      </Button>
    </div>
  );
}
