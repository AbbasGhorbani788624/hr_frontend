import { Select } from "../ui/Select";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import {
  managementLevels,
  type ManagementLevel,
} from "../positions/positionSchema";

const fieldClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary";

const managementLevelLabels: Record<ManagementLevel, string> = {
  TOP: "ارشد",
  MIDDLE: "میانی",
  FIRST_LINE: "خط اول",
};

export type QuickCreatedPosition = {
  id: string;
  title: string;
  positionCode: string;
  linkDepartmentOnUnitSave: boolean;
};

export function QuickCreateManagerPositionModal({
  isOpen,
  structuralDepartmentId,
  unitNotCreatedYet,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  /** واحد ساختاری موجود (ویرایش واحد) — پست به همین واحد وصل می‌شود */
  structuralDepartmentId: string | null;
  /** واحد هنوز ذخیره نشده — بعد از ایجاد واحد، departmentId پست به‌روز می‌شود */
  unitNotCreatedYet: boolean;
  onClose: () => void;
  onCreated: (position: QuickCreatedPosition) => void;
}) {
  const [title, setTitle] = useState("");
  const [managementLevel, setManagementLevel] =
    useState<ManagementLevel>("FIRST_LINE");
  const [error, setError] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const trimmed = title.trim();
      if (!trimmed) {
        throw new Error("عنوان پست الزامی است.");
      }
      const res = await api.post<{
        success: true;
        data: { id: string; title: string; positionCode: string };
      }>("/company/positions", {
        title: trimmed,
        positionType: "MANAGERIAL",
        managementLevel,
        capacity: 1,
        isManagerial: true,
        status: "ACTIVE",
        departmentId: structuralDepartmentId,
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      onCreated({
        id: data.id,
        title: data.title,
        positionCode: data.positionCode,
        linkDepartmentOnUnitSave: unitNotCreatedYet,
      });
      setTitle("");
      setManagementLevel("FIRST_LINE");
      setError("");
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "ایجاد پست ناموفق بود.")),
  });

  const handleClose = () => {
    if (createMutation.isPending) return;
    setError("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title="ایجاد پست مدیر"
      description="پست جدید فقط در کاتالوگ پست‌ها ثبت می‌شود؛ هیچ کارمندی به‌صورت خودکار به آن منتسب نمی‌شود."
      onClose={handleClose}
      closeDisabled={createMutation.isPending}
      size="sm"
      footer={
        <>
          <Button
            type="button"
            onClick={handleClose}
            disabled={createMutation.isPending}
            className="h-10 rounded-xl border border-border px-4 text-sm"
          >
            انصراف
          </Button>
          <Button
            type="button"
            disabled={createMutation.isPending || !title.trim()}
            onClick={() => void createMutation.mutate()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm text-white"
          >
            {createMutation.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : null}
            ایجاد و انتخاب
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">
          عنوان پست
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={fieldClass}
            placeholder="مثلاً مدیر منابع انسانی"
            autoFocus
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          سطح مدیریتی
          <Select
            value={managementLevel}
            onChange={(e) =>
              setManagementLevel(e.target.value as ManagementLevel)
            }
            className={fieldClass}
          >
            {managementLevels.map((level) => (
              <option key={level} value={level}>
                {managementLevelLabels[level]}
              </option>
            ))}
          </Select>
        </label>
        {unitNotCreatedYet ? (
          <p className="text-xs leading-5 text-text-secondary">
            پس از ذخیرهٔ واحد، این پست به‌عنوان واحد ساختاری همان واحد هم تنظیم
            می‌شود.
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}