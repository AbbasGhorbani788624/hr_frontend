import {
  BarChart3,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Moon,
  Network,
  Sun,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { getApiErrorMessage } from "../lib/api";

type LoginPageProps = {
  onLogin: (identifier: string, password: string) => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
};

export function LoginPage({
  onLogin,
  authError,
  clearAuthError,
}: LoginPageProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => window.localStorage.getItem("theme") === "dark",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [helpMessage, setHelpMessage] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    window.localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setHelpMessage("");
    clearAuthError();

    const normalizedIdentifier = identifier.trim();
    if (normalizedIdentifier.length < 3 || normalizedIdentifier.length > 30) {
      setErrorMessage("نام کاربری یا ایمیل باید بین ۳ تا ۳۰ نویسه باشد.");
      return;
    }

    if (password.length < 5 || password.length > 20) {
      setErrorMessage("رمز عبور باید بین ۵ تا ۲۰ نویسه باشد.");
      return;
    }

    setIsSubmitting(true);

    try {
      await onLogin(normalizedIdentifier, password);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "ورود انجام نشد. لطفاً اطلاعات خود را بررسی و دوباره تلاش کنید.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className="grid min-h-dvh overflow-x-hidden bg-background lg:grid-cols-2"
      dir="ltr"
    >
      <section
        className="relative hidden min-h-dvh flex-col overflow-hidden bg-primary px-8 py-4 text-white sm:px-10 lg:flex xl:px-14"
        dir="rtl"
        aria-label="معرفی سامانه"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/15">
            <UsersRound className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight">Ratorai HR</p>
            <p className="mt-1 text-xs text-white/75">
              Human Resource Management System
            </p>
          </div>
        </div>

        <div className="my-auto py-8">
          <div className="mx-auto mb-8 flex max-h-64 w-full max-w-lg items-center justify-center overflow-hidden rounded-3xl bg-white p-3 sm:p-5">
            <img
              src="/images/Wooden%20HR%20Team%20Management%20Blocks.png"
              alt="ساختار تیم و مدیریت منابع انسانی"
              className="max-h-56 w-full object-contain"
            />
          </div>

          <p className="mb-3 text-sm font-medium text-white/75">
            نیروی انسانی، مهم‌ترین سرمایهٔ هر سازمان
          </p>
          <h1 className="max-w-xl text-2xl font-bold leading-relaxed sm:text-3xl xl:text-4xl">
            مدیریت سرمایه‌های انسانی، آغاز رشد سازمان شماست
          </h1>

          <ul className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <li className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm">
              <UsersRound
                className="size-5 shrink-0 text-white/90"
                aria-hidden="true"
              />
              <span>مدیریت یکپارچه منابع انسانی</span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm">
              <BarChart3
                className="size-5 shrink-0 text-white/90"
                aria-hidden="true"
              />
              <span>ارزیابی و توسعه عملکرد</span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm">
              <Network
                className="size-5 shrink-0 text-white/90"
                aria-hidden="true"
              />
              <span>برنامه‌ریزی هوشمند منابع انسانی</span>
            </li>
          </ul>
        </div>
      </section>

      <section
        className="flex min-h-dvh items-center justify-center px-4 py-8 sm:px-8 lg:px-10 xl:px-16"
        dir="rtl"
      >
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-light text-primary">
              <UsersRound className="size-6" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold text-text-primary">
              Ratorai HR
            </span>
          </div>

          <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-9">
            <div className="mb-8 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-primary">
                  به Ratorai HR خوش آمدید
                </p>
                <h2 className="mt-2 text-2xl font-bold leading-relaxed text-text-primary">
                  ورود به سامانه مدیریت منابع انسانی
                </h2>
                <p className="mt-2 text-sm leading-6 text-text-secondary">
                  برای ادامه، نام کاربری و رمز عبور خود را وارد کنید.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setIsDarkMode((isDark) => !isDark)}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-text-secondary transition-colors hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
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

            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <div>
                <label
                  htmlFor="identifier"
                  className="mb-2 block text-sm font-medium text-text-primary"
                >
                  نام کاربری یا ایمیل
                </label>
                <div className="relative">
                  <Input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    dir="rtl"
                    required
                    minLength={3}
                    maxLength={100}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="نام کاربری یا ایمیل خود را وارد کنید"
                    className="h-12 w-full rounded-xl border border-border bg-background pr-3 pl-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <UserRound
                    className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-text-secondary"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-text-primary"
                >
                  رمز عبور
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-text-secondary"
                    aria-hidden="true"
                  />
                  <Input
                    id="password"
                    name="password"
                    type={isPasswordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    minLength={5}
                    maxLength={20}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="رمز عبور خود را وارد کنید"
                    className="h-12 w-full rounded-xl border border-border bg-background px-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <Button
                    type="button"
                    onClick={() =>
                      setIsPasswordVisible((isVisible) => !isVisible)
                    }
                    className="absolute left-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                    aria-label={
                      isPasswordVisible
                        ? "مخفی کردن رمز عبور"
                        : "نمایش رمز عبور"
                    }
                  >
                    {isPasswordVisible ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              {(errorMessage || authError) && (
                <p
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
                >
                  {errorMessage || authError}
                </p>
              )}
              {helpMessage && (
                <p
                  role="status"
                  className="rounded-xl border border-border bg-background px-4 py-3 text-sm leading-6 text-text-secondary"
                >
                  {helpMessage}
                </p>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 focus:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isSubmitting && (
                  <LoaderCircle
                    className="size-5 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {isSubmitting ? "در حال ورود..." : "ورود به سامانه"}
              </Button>
            </form>

            <p className="mt-7 text-center text-xs leading-5 text-text-secondary">
              ورود امن به سامانه مدیریت منابع انسانی Ratorai
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
