import { useState, type FormEvent } from "react";
import {
  ChevronDown,
  Eye,
  LoaderCircle,
  MoreVertical,
  Pencil,
  Replace,
  SquareX,
  StopCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../auth/auth-context";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { formatPersianDate } from "./profileTableUtils";
import { PositionAssignmentStatusBadge } from "./PositionAssignmentStatusBadge";
import {
  assignmentActionCopy,
  hasAssignmentStarted,
  hasOperationalProfile,
  todayUtc,
} from "./positionAssignmentUi";
import type {
  PositionAssignment,
  PositionAssignmentResponse,
  PositionOption,
} from "./positionProfileSchema";
import { PositionAssignmentForm } from "./PositionAssignmentForm";

type AdminOperation = "correct" | "cancel" | "delete";
type DialogMode =
  | "details"
  | "end"
  | "transfer-end"
  | "transfer-create"
  | AdminOperation
  | null;

type OperationResponse = {
  success: true;
  message: string;
  data: { assignmentId: string };
};

const fieldClassName =
  "mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

function MenuItem({
  label,
  hint,
  disabled,
  onClick,
  icon: Icon,
  variant = "default",
}: {
  label: string;
  hint?: string;
  disabled?: boolean;
  onClick: () => void;
  icon: typeof Eye;
  variant?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-right text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        variant === "danger"
          ? "text-danger hover:bg-danger/10"
          : "text-text-primary hover:bg-background"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-xs leading-5 text-text-secondary">
            {hint}
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function PositionAssignmentActions({
  assignment,
  availablePositions,
  onCompleted,
  onEditAssignment,
}: {
  assignment: PositionAssignment;
  availablePositions: PositionOption[];
  onCompleted: () => void;
  onEditAssignment: () => void;
}) {
  const { hasAnyRole } = useAuth();
  const isAdmin = hasAnyRole(["COMPANY_ADMIN"]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<DialogMode>(null);
  const [positionId, setPositionId] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [endDate, setEndDate] = useState(todayUtc());
  const [transferEndDate, setTransferEndDate] = useState(todayUtc());
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isTerminal =
    assignment.status === "ENDED" || assignment.status === "CANCELLED";
  const hasStarted = hasAssignmentStarted(assignment);
  const operationalProfile = hasOperationalProfile(assignment);
  const correctionOptions = availablePositions.filter(
    (item) => item.id !== assignment.positionId,
  );

  const canEditMetadata = !isTerminal;
  const canEnd =
    (assignment.status === "ACTIVE" || assignment.status === "SUSPENDED") &&
    !isTerminal;
  const canTransfer = canEnd && correctionOptions.length > 0 && hasStarted;
  const canAdminCorrect =
    isAdmin && !isTerminal && correctionOptions.length > 0;
  const canAdminCancel = isAdmin && !isTerminal && !hasStarted;
  const deleteBlockedByOperationalHistory = operationalProfile;

  const openMode = (next: DialogMode) => {
    setMenuOpen(false);
    setMode(next);
    setPositionId("");
    setReason("");
    setConfirmed(false);
    setEndDate(assignment.endDate || todayUtc());
    setTransferEndDate(todayUtc());
    setErrorMessage("");
  };

  const closeMode = () => {
    if (isSaving) return;
    setMode(null);
    setErrorMessage("");
  };

  const runEnd = async (date: string) => {
    if (date < assignment.startDate) {
      setErrorMessage("تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.");
      return;
    }
    setIsSaving(true);
    try {
      await api.patch<PositionAssignmentResponse>(
        `/me/profile/person/positions/${encodeURIComponent(assignment.id)}`,
        {
          assignmentType: assignment.assignmentType,
          isPrimary: false,
          startDate: assignment.startDate,
          endDate: date,
          allocationPercentage: assignment.allocationPercentage,
          status: "ENDED",
        },
      );
      toast.success("فعالیت در این پست پایان یافت.");
      setMode(null);
      onCompleted();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "خاتمه انتساب انجام نشد."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdminSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!confirmed) {
      setErrorMessage("برای ادامه، تأیید نهایی را علامت بزنید.");
      return;
    }

    setIsSaving(true);
    try {
      const basePath = `/company/position-assignments/${encodeURIComponent(assignment.id)}`;
      if (mode === "correct") {
        await api.post<OperationResponse>(`${basePath}/correct`, {
          positionId,
          reason: reason.trim(),
        });
        toast.success("پست انتساب اصلاح شد.");
      } else if (mode === "cancel") {
        await api.post<OperationResponse>(`${basePath}/cancel`, {
          reason: reason.trim(),
        });
        toast.success("انتساب لغو شد.");
      } else if (mode === "delete") {
        await api.delete<OperationResponse>(basePath, {
          data: { reason: reason.trim() },
        });
        toast.success("انتساب از فهرست کنار گذاشته شد.");
      }
      setMode(null);
      onCompleted();
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "عملیات روی انتساب پست انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransferEnd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmed) {
      setErrorMessage("برای ادامه، تأیید را علامت بزنید.");
      return;
    }
    if (transferEndDate < assignment.startDate) {
      setErrorMessage("تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.");
      return;
    }
    setIsSaving(true);
    try {
      await api.patch<PositionAssignmentResponse>(
        `/me/profile/person/positions/${encodeURIComponent(assignment.id)}`,
        {
          assignmentType: assignment.assignmentType,
          isPrimary: false,
          startDate: assignment.startDate,
          endDate: transferEndDate,
          allocationPercentage: assignment.allocationPercentage,
          status: "ENDED",
        },
      );
      setConfirmed(false);
      setErrorMessage("");
      setMode("transfer-create");
      toast.message("پایان پست قبلی ثبت شد؛ اکنون پست جدید را ثبت کنید.");
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "خاتمه انتساب قبلی انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const adminCopy =
    mode === "correct"
      ? assignmentActionCopy.correct
      : mode === "cancel"
        ? assignmentActionCopy.cancel
        : mode === "delete"
          ? assignmentActionCopy.delete
          : null;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 mb-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">
            عملیات این انتساب
          </h3>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            هر عملیات فقط یک هدف مشخص دارد؛ قبل از اجرا توضیح آن را بخوانید.
          </p>
        </div>
        <div aria-label="منوی عملیات" className="relative">
          <Button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface"
          >
            <MoreVertical className="size-4" aria-hidden="true" />
            انتخاب عملیات
            <ChevronDown className="size-4" aria-hidden="true" />
          </Button>
          {menuOpen ? (
            <div
              role="menu"
              className="absolute start-0 top-[calc(100%+0.5rem)] z-20 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-2 shadow-lg"
            >
              <MenuItem
                label="مشاهده جزئیات"
                icon={Eye}
                onClick={() => openMode("details")}
              />
              <MenuItem
                label="اصلاح اطلاعات"
                hint={
                  canEditMetadata
                    ? "تاریخ‌ها، نوع انتساب و درصد تخصیص"
                    : "این انتساب قابل ویرایش نیست"
                }
                disabled={!canEditMetadata}
                icon={Pencil}
                onClick={() => {
                  closeMode();
                  onEditAssignment();
                }}
              />
              <MenuItem
                label="پایان فعالیت در این پست"
                hint={
                  canEnd
                    ? "برای پایان واقعی فعالیت در همین پست"
                    : "فقط برای انتساب فعال یا معلق"
                }
                disabled={!canEnd}
                icon={StopCircle}
                onClick={() => openMode("end")}
              />
              <MenuItem
                label="انتقال به پست دیگر"
                hint={
                  canTransfer
                    ? "خاتمه پست فعلی + ثبت پست جدید"
                    : !hasStarted
                      ? "ابتدا فعالیت در پست شروع شود یا از لغو استفاده کنید"
                      : "پست دیگری برای انتخاب موجود نیست"
                }
                disabled={!canTransfer}
                icon={Replace}
                onClick={() => openMode("transfer-end")}
              />
              {isAdmin ? (
                <>
                  <hr className="my-1 border-border" />
                  <MenuItem
                    label="اصلاح پست ثبت‌شده"
                    hint={
                      canAdminCorrect
                        ? "فقط وقتی پست از ابتدا اشتباه بوده و سابقه عملیاتی ندارید"
                        : "در دسترس نیست"
                    }
                    disabled={!canAdminCorrect}
                    icon={Pencil}
                    onClick={() => openMode("correct")}
                  />
                  <MenuItem
                    label="لغو انتساب"
                    hint={
                      canAdminCancel
                        ? "فقط قبل از شروع فعالیت"
                        : hasStarted
                          ? "فعالیت شروع شده؛ از «پایان فعالیت» استفاده کنید"
                          : "برای این وضعیت مجاز نیست"
                    }
                    disabled={!canAdminCancel}
                    icon={SquareX}
                    onClick={() => openMode("cancel")}
                    variant="danger"
                  />
                  <MenuItem
                    label="حذف از فهرست"
                    hint={
                      deleteBlockedByOperationalHistory
                        ? "سوابق عملکرد یا شایستگی ثبت شده؛ حذف مجاز نیست"
                        : "فقط برای انتساب بدون سابقه عملیاتی"
                    }
                    disabled={!isAdmin || deleteBlockedByOperationalHistory}
                    icon={Trash2}
                    onClick={() => openMode("delete")}
                    variant="danger"
                  />
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <Modal
        isOpen={mode === "details"}
        onClose={closeMode}
        title="جزئیات انتساب"
        description={assignment.position.title}
        size="lg"
      >
        <div className="space-y-4">
          <PositionAssignmentStatusBadge assignment={assignment} />
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background p-3">
              <dt className="text-xs text-text-secondary">کد پست</dt>
              <dd className="mt-1 text-sm font-semibold">
                {toFarsiNumber(assignment.position.positionCode)}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <dt className="text-xs text-text-secondary">تاریخ شروع</dt>
              <dd className="mt-1 text-sm font-semibold">
                {formatPersianDate(assignment.startDate)}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <dt className="text-xs text-text-secondary">تاریخ پایان</dt>
              <dd className="mt-1 text-sm font-semibold">
                {formatPersianDate(assignment.endDate) || "ثبت نشده"}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <dt className="text-xs text-text-secondary">وضعیت فعالیت</dt>
              <dd className="mt-1 text-sm font-semibold">
                {hasStarted ? "فعالیت در این پست آغاز شده" : "هنوز شروع نشده"}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-background p-3 sm:col-span-2">
              <dt className="text-xs text-text-secondary">سوابق ثبت‌شده</dt>
              <dd className="mt-1 text-sm leading-6">
                {assignment.performance.performances.length} مورد عملکرد،{" "}
                {assignment.competencies.competencies.length} مورد شایستگی
              </dd>
            </div>
          </dl>
        </div>
      </Modal>

      <Modal
        isOpen={mode === "end"}
        onClose={closeMode}
        title={assignmentActionCopy.end.title}
        description={assignmentActionCopy.end.intro}
        closeDisabled={isSaving}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!confirmed) {
              setErrorMessage("تأیید نهایی را علامت بزنید.");
              return;
            }
            void runEnd(endDate);
          }}
        >
          <p className="text-sm leading-6 text-text-secondary">
            {assignmentActionCopy.end.detail}
          </p>
          <p className="text-sm leading-6 text-text-secondary">
            {assignmentActionCopy.end.history}
          </p>
          <p className="text-sm text-text-primary">
            پست: <strong>{assignment.position.title}</strong>
          </p>
          <label className="block text-sm font-medium text-text-primary">
            تاریخ پایان تصدی *
            <PersianDatePicker
              required
              value={endDate}
              onChange={setEndDate}
              disabled={isSaving}
              className={fieldClassName}
            />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.currentTarget.checked)}
              disabled={isSaving}
              className="mt-1 size-4 accent-primary"
            />
            پیامد این عملیات را می‌دانم و تأیید می‌کنم.
          </label>
          {errorMessage ? (
            <p className="text-sm text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              onClick={closeMode}
              disabled={isSaving}
              className="rounded-xl border border-border px-4 py-2 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !endDate}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              {isSaving ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : null}
              {assignmentActionCopy.end.confirm}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={mode === "transfer-end"}
        onClose={closeMode}
        title={assignmentActionCopy.transfer.title}
        description={`گام ۱ از ۲ — پایان فعالیت در «${assignment.position.title}»`}
        closeDisabled={isSaving}
        size="lg"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => void handleTransferEnd(event)}
        >
          <p className="text-sm leading-6 text-text-secondary">
            {assignmentActionCopy.transfer.intro}
          </p>
          <p className="text-sm leading-6 text-text-secondary">
            {assignmentActionCopy.transfer.detail}
          </p>
          <label className="block text-sm font-medium text-text-primary">
            تاریخ پایان در پست قبلی *
            <PersianDatePicker
              required
              value={transferEndDate}
              onChange={setTransferEndDate}
              disabled={isSaving}
              className={fieldClassName}
            />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.currentTarget.checked)}
              disabled={isSaving}
              className="mt-1 size-4 accent-primary"
            />
            می‌خواهم فعالیت در پست فعلی را پایان دهم و سپس پست جدید ثبت کنم.
          </label>
          {errorMessage ? (
            <p className="text-sm text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={closeMode} disabled={isSaving}>
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-primary text-white"
            >
              {assignmentActionCopy.transfer.confirm}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={mode === "transfer-create"}
        onClose={closeMode}
        title="گام ۲ از ۲ — ثبت پست جدید"
        description="تاریخ شروع پست جدید باید بعد از پایان پست قبلی باشد."
        size="lg"
        closeDisabled={isSaving}
      >
        <PositionAssignmentForm
          availablePositions={correctionOptions}
          defaultStartDate={transferEndDate}
          minStartDate={transferEndDate}
          onCancel={closeMode}
          onSaved={() => {
            setMode(null);
            toast.success("انتقال به پست جدید ثبت شد.");
            onCompleted();
          }}
        />
      </Modal>

      {adminCopy &&
      (mode === "correct" || mode === "cancel" || mode === "delete") ? (
        <Modal
          isOpen
          onClose={closeMode}
          title={adminCopy.title}
          description={adminCopy.intro}
          closeDisabled={isSaving}
          size="lg"
        >
          <form
            className="space-y-4"
            onSubmit={(event) => void handleAdminSubmit(event)}
          >
            <p className="text-sm leading-6 text-text-secondary">
              {adminCopy.detail}
            </p>
            <p className="text-sm leading-6 text-text-secondary">
              {adminCopy.history}
            </p>
            {mode === "correct" ? (
              <label className="block text-sm font-medium text-text-primary">
                پست صحیح *
                <select
                  required
                  value={positionId}
                  onChange={(event) => setPositionId(event.currentTarget.value)}
                  disabled={isSaving}
                  className={fieldClassName}
                >
                  <option value="">انتخاب پست</option>
                  {correctionOptions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.title} — {toFarsiNumber(position.positionCode)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="block text-sm font-medium text-text-primary">
              دلیل *
              <textarea
                required
                maxLength={2000}
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.currentTarget.value)}
                disabled={isSaving}
                className={fieldClassName}
              />
            </label>
            <label className="flex items-start gap-3 text-sm leading-6">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.currentTarget.checked)}
                disabled={isSaving}
                className="mt-1 size-4 accent-primary"
              />
              عملیات و دلیل را تأیید می‌کنم.
            </label>
            {errorMessage ? (
              <p className="text-sm text-danger" role="alert">
                {errorMessage}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" onClick={closeMode} disabled={isSaving}>
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={
                  isSaving ||
                  !reason.trim() ||
                  !confirmed ||
                  (mode === "correct" && !positionId)
                }
                className={
                  mode === "correct"
                    ? "bg-primary text-white"
                    : "bg-danger text-white"
                }
              >
                {isSaving ? "در حال ثبت..." : adminCopy.confirm}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}
