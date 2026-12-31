import {
  ChartNoAxesColumnIncreasing,
  Eye,
  EyeOff,
  Headphones,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getApiErrorMessage } from "../lib/api";
import { Select } from "../components/ui/Select";
import "./login/login-page.css";

type LoginPageProps = {
  onLogin: (identifier: string, password: string) => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
};

const features = [
  { icon: Users, label: "سازمان‌دهی منابع انسانی" },
  { icon: Settings, label: "مدیریت ساختار سازمانی" },
  { icon: ChartNoAxesColumnIncreasing, label: "گزارش‌های تحلیلی" },
  { icon: Headphones, label: "پشتیبانی و راهنما" },
] as const;

/** حساب‌های دمو — فقط در حالت توسعه (Vite dev) */
const DEV_QUICK_USERS = [
  { username: "Alice.rhn", label: "مدیر شرکت (admin)" },
  { username: "ratoor.hrmgr", label: "مدیر منابع انسانی" },
  { username: "ratoor.hrlead", label: "سرپرست منابع انسانی" },
] as const;

const showDevQuickLogin = import.meta.env.DEV;

export function LoginPage({
  onLogin,
  authError,
  clearAuthError,
}: LoginPageProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("abbas7@");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");
  const identifierInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    identifierInputRef.current?.focus();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError("");
    clearAuthError();

    const normalizedIdentifier = identifier.trim();
    if (normalizedIdentifier.length < 3 || normalizedIdentifier.length > 30) {
      setValidationError("نام کاربری یا ایمیل باید بین ۳ تا ۳۰ نویسه باشد.");
      return;
    }

    if (password.length < 5 || password.length > 20) {
      setValidationError("رمز عبور باید بین ۵ تا ۲۰ نویسه باشد.");
      return;
    }

    setIsSubmitting(true);

    try {
      await onLogin(normalizedIdentifier, password);
    } catch (error) {
      setValidationError(
        getApiErrorMessage(
          error,
          "ورود انجام نشد. لطفاً اطلاعات خود را بررسی و دوباره تلاش کنید.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = validationError || authError;

  const applyQuickUsername = (username: string) => {
    setIdentifier(username);
    setValidationError("");
    clearAuthError();
    identifierInputRef.current?.focus();
  };

  return (
    <main className="rator-login" dir="ltr" lang="fa">
      <section className="rator-login__hero" aria-label="معرفی سامانه">
        <div className="rator-login__hero-art" aria-hidden="true" />
        <div className="rator-login__hero-overlay" dir="rtl">
          <header className="rator-login__brand">
            <span className="rator-login__brand-icon">
              <Users className="size-7" aria-hidden="true" />
            </span>
            <div>
              <p className="rator-login__brand-title">Ratorai HR</p>
              <p className="rator-login__brand-sub">
                Human Resources Management System
              </p>
            </div>
          </header>

      
          <div className="rator-login__features">
            {features.map(({ icon: Icon, label }) => (
              <div key={label} className="rator-login__feature">
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rator-login__auth" dir="rtl" aria-label="ورود به سامانه">
        <article className="rator-login__panel">
          <div className="rator-login__panel-badge">
            <Users className="size-6" aria-hidden="true" />
          </div>

          <h1 className="rator-login__panel-title">
            ورود به سامانه مدیریت منابع انسانی
          </h1>
          <p className="rator-login__panel-brand">
            <span aria-hidden="true">راتورای </span>
            <span className="text-[#08baff]">HR</span>
          </p>
          <p className="rator-login__panel-desc">
            برای ادامه، نام کاربری و رمز عبور خود را وارد کنید.
          </p>

          <form className="rator-login__form" onSubmit={handleSubmit} noValidate>
            {showDevQuickLogin ? (
              <div className="rator-login__dev-quick">
                <label className="rator-login__dev-quick-label" htmlFor="dev-quick-user">
                  ورود سریع (توسعه)
                </label>
                <Select
                  id="dev-quick-user"
                  className="rator-login__dev-quick-select"
                  dir="ltr"
                  value={
                    DEV_QUICK_USERS.some((u) => u.username === identifier)
                      ? identifier
                      : ""
                  }
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value) {
                      applyQuickUsername(value);
                    }
                  }}
                  disabled={isSubmitting}
                >
                  <option value="">— انتخاب نام کاربری دمو —</option>
                  {DEV_QUICK_USERS.map((user) => (
                    <option key={user.username} value={user.username}>
                      {user.label} ({user.username})
                    </option>
                  ))}
                </Select>
                <p className="rator-login__dev-quick-hint">
                  با انتخاب، نام کاربری پر می‌شود؛ سپس «ورود به سامانه» را بزنید.
                </p>
              </div>
            ) : null}

            <label className="sr-only" htmlFor="login-identifier">
              نام کاربری
            </label>
            <div className="rator-login__field">
              <UserRound className="rator-login__field-icon" aria-hidden="true" />
              <input
                ref={identifierInputRef}
                id="login-identifier"
                dir={"ltr"}
          style={{
            direction: "ltr",
            textAlign: "left",
            unicodeBidi: "isolate",
          }}
                className="rator-login__input"
                name="identifier"
                type="text"
                autoComplete="username"
                autoFocus
                placeholder="نام کاربری "
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <label className="sr-only" htmlFor="login-password">
              رمز عبور
            </label>
            <div className="rator-login__field">
              <LockKeyhole
                className="rator-login__field-icon"
                aria-hidden="true"
              />
              <input
               style={{
                direction: "ltr",
                textAlign: "left",
                unicodeBidi: "isolate",
              }}
              dir="ltr"
                id="login-password"
                className="rator-login__input"
                name="password"
                type={isPasswordVisible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="رمز عبور"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="rator-login__toggle"
                onClick={() => setIsPasswordVisible((value) => !value)}
                aria-label={
                  isPasswordVisible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"
                }
                disabled={isSubmitting}
              >
                {isPasswordVisible ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {displayError ? (
              <p className="rator-login__alert" role="alert">
                {displayError}
              </p>
            ) : null}

            <button
              type="submit"
              className="rator-login__submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="size-5" aria-hidden="true" />
              )}
              <span>{isSubmitting ? "در حال ورود..." : "ورود به سامانه"}</span>
            </button>
          </form>
        </article>
      </section>
    </main>
  );
}