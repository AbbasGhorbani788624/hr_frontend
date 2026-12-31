import { useState, type FormEvent } from "react";
import { KeyRound, LoaderCircle, Monitor, RefreshCw, ShieldCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../auth/auth-context";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPersianDate } from "../utils/persianDate";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type SecuritySession = {
  id: string;
  device: string | null;
  browser: string | null;
  operatingSystem: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastActivityAt: string | null;
  expiresAt: string;
  status: "ACTIVE";
  isCurrent: boolean;
};

type SessionListResponse = {
  success: true;
  data: SecuritySession[];
};

type PendingRevocation =
  | { kind: "session"; session: SecuritySession }
  | { kind: "others" }
  | null;

const fieldClassName =
  "h-11 w-full rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export function SuperAdminSecurityPage() {
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const [pendingRevocation, setPendingRevocation] =
    useState<PendingRevocation>(null);
  const [reauthPassword, setReauthPassword] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [isRevoking, setIsRevoking] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const sessionsQuery = useQuery({
    queryKey: ["super-admin", "security", "sessions"],
    queryFn: async () =>
      (await api.get<SessionListResponse>("/admin/security/sessions")).data,
  });
  const sessions = sessionsQuery.data?.data ?? [];
  const otherSessionCount = sessions.filter((session) => !session.isCurrent).length;

  const closeRevocation = () => {
    if (isRevoking) return;
    setPendingRevocation(null);
    setReauthPassword("");
    setSessionError("");
  };

  const confirmRevocation = async () => {
    if (!pendingRevocation) return;
    setSessionError("");
    setIsRevoking(true);
    try {
      if (pendingRevocation.kind === "others") {
        await api.post("/admin/security/sessions/revoke-others", {
          currentPassword: reauthPassword,
        });
        toast.success("نشست‌های دیگر باطل شدند.");
      } else {
        const { data } = await api.delete<{
          success: true;
          data: { sessionId: string; isCurrent: boolean };
        }>(
          `/admin/security/sessions/${encodeURIComponent(pendingRevocation.session.id)}`,
          { data: { currentPassword: reauthPassword } },
        );
        if (data.data.isCurrent) {
          setPendingRevocation(null);
          setReauthPassword("");
          await logout();
          return;
        }
        toast.success("نشست انتخاب‌شده باطل شد.");
      }

      setPendingRevocation(null);
      setReauthPassword("");
      setSessionError("");
      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "security", "sessions"],
      });
    } catch (error) {
      setSessionError(
        getApiErrorMessage(error, "ابطال نشست انجام نشد."),
      );
    } finally {
      setIsRevoking(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("تکرار گذرواژه با گذرواژهٔ جدید یکسان نیست.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await api.post("/admin/security/password", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("گذرواژه تغییر کرد و نشست جاری فعال ماند.");
      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "security", "sessions"],
      });
    } catch (error) {
      setPasswordError(
        getApiErrorMessage(error, "تغییر گذرواژه انجام نشد."),
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-primary">حساب Super Admin</p>
            <h1 className="mt-1 text-xl font-bold text-text-primary">
              امنیت و نشست‌ها
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          نشست‌های فعال حساب خود را بررسی کنید و برای عملیات حساس، گذرواژهٔ فعلی را دوباره تأیید کنید.
        </p>
      </header>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">نشست‌های فعال</h2>
            <p className="mt-1 text-sm text-text-secondary">
              نشست جاری با نشست‌های دیگر حساب مشخص شده است.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={() => void sessionsQuery.refetch()}
              disabled={sessionsQuery.isFetching}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium hover:bg-surface-hover disabled:opacity-50"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              تازه‌سازی
            </Button>
            <Button
              type="button"
              onClick={() => {
                setSessionError("");
                setPendingRevocation({ kind: "others" });
              }}
              disabled={otherSessionCount === 0 || sessionsQuery.isLoading}
              className="h-10 rounded-xl bg-danger px-3 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              خروج از نشست‌های دیگر
            </Button>
          </div>
        </div>

        {sessionsQuery.isLoading && (
          <p className="py-8 text-center text-sm text-text-secondary">
            در حال دریافت نشست‌ها...
          </p>
        )}
        {sessionsQuery.isError && (
          <p className="py-6 text-center text-sm text-danger" role="alert">
            {getApiErrorMessage(
              sessionsQuery.error,
              "دریافت نشست‌ها انجام نشد.",
            )}
          </p>
        )}
        {!sessionsQuery.isLoading && !sessionsQuery.isError && sessions.length === 0 && (
          <p className="py-8 text-center text-sm text-text-secondary">
            نشست فعالی برای این حساب پیدا نشد.
          </p>
        )}

        <div className="space-y-3">
          {sessions.map((session) => (
            <article
              key={session.id}
              className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-text-secondary">
                  <Monitor className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-text-primary">
                    <span>
                      {[session.device, session.browser, session.operatingSystem]
                        .filter(Boolean)
                        .join(" · ") || "دستگاه نامشخص"}
                    </span>
                    {session.isCurrent && (
                      <span className="rounded-full bg-primary-light px-2 py-0.5 text-xs text-primary">
                        نشست جاری
                      </span>
                    )}
                  </div>
                  <p className="text-text-secondary">
                    IP: {session.ipAddress ?? "ثبت نشده"}
                  </p>
                  <p className="text-text-secondary">
                    ایجاد: {formatPersianDate(session.createdAt)}
                    {" · "}
                    آخرین فعالیت:{" "}
                    {session.lastActivityAt
                      ? formatPersianDate(session.lastActivityAt)
                      : "اطلاعات ثبت نشده"}
                  </p>
                  <p className="text-text-secondary">
                    اعتبار تا: {formatPersianDate(session.expiresAt)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={() => {
                  setSessionError("");
                  setPendingRevocation({ kind: "session", session });
                }}
                className="h-9 shrink-0 rounded-lg border border-danger/40 px-3 text-sm text-danger hover:bg-danger/10"
              >
                خروج از این نشست
              </Button>
            </article>
          ))}
        </div>
      </section>

      <form
        onSubmit={(event) => void updatePassword(event)}
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-primary" aria-hidden="true" />
          <h2 className="font-bold text-text-primary">تغییر گذرواژه</h2>
        </div>
        <p className="text-sm leading-6 text-text-secondary">
          گذرواژهٔ فعلی برای تأیید هویت لازم است. نشست جاری حفظ و نشست‌های دیگر پس از تغییر گذرواژه باطل می‌شوند.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text-primary">گذرواژهٔ فعلی</span>
            <Input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.currentTarget.value)}
              autoComplete="current-password"
              minLength={5}
              maxLength={72}
              required
              className={fieldClassName}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text-primary">گذرواژهٔ جدید</span>
            <Input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.currentTarget.value)}
              autoComplete="new-password"
              minLength={5}
              maxLength={20}
              required
              className={fieldClassName}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text-primary">تکرار گذرواژهٔ جدید</span>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.currentTarget.value)}
              autoComplete="new-password"
              minLength={5}
              maxLength={20}
              required
              className={fieldClassName}
            />
          </label>
        </div>
        {passwordError && (
          <p className="text-sm leading-6 text-danger" role="alert">
            {passwordError}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isChangingPassword}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
          >
            {isChangingPassword && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            تغییر گذرواژه
          </Button>
        </div>
      </form>

      <Modal
        isOpen={pendingRevocation !== null}
        title="تأیید مجدد هویت"
        description="برای خروج از نشست، گذرواژهٔ فعلی حساب را وارد کنید."
        onClose={closeRevocation}
        closeDisabled={isRevoking}
        footer={
          <>
            <Button
              type="button"
              onClick={closeRevocation}
              disabled={isRevoking}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void confirmRevocation()}
              disabled={isRevoking || !reauthPassword}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {isRevoking && (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              )}
              تأیید خروج
            </Button>
          </>
        }
      >
        {pendingRevocation?.kind === "session" && (
          <p className="mb-3 text-sm text-text-secondary">
            این نشست{pendingRevocation.session.isCurrent ? " جاری " : " "}
            از سامانه خارج خواهد شد.
          </p>
        )}
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-text-primary">گذرواژهٔ فعلی</span>
          <Input
            type="password"
            value={reauthPassword}
            onChange={(event) => setReauthPassword(event.currentTarget.value)}
            autoComplete="current-password"
            minLength={5}
            maxLength={72}
            className={fieldClassName}
          />
        </label>
        {sessionError && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {sessionError}
          </p>
        )}
        {pendingRevocation?.kind === "others" && (
          <p className="mt-3 text-sm text-text-secondary">
            نشست جاری حفظ می‌شود؛ تعداد نشست‌های فعال دیگر:{" "}
            {toFarsiNumber(otherSessionCount)}
          </p>
        )}
      </Modal>
    </section>
  );
}
