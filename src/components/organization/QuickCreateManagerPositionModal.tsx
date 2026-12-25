import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";

const fieldClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary";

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
        managementLevel: null,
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
      setError("");
    },
    onError: (e) => setError(getApiErrorMessage(e, "ایجاد پست ناموفق بود.")),
  });

  return (
    <Modal
      isOpen={isOpen}
      title="پست مدیر جدید"
      onClose={() => !createMutation.isPending && onClose()}
      footer={
        <>
          <Button
            type="button"
            onClick={onClose}
            disabled={createMutation.isPending}
            className="h-10 rounded-xl border border-border px-4 text-sm"
          >
            انصراف
          </Button>
          <Button
            type="button"
            disabled={createMutation.isPending || !title.trim()}
            onClick={() => void createMutation.mutate()}
            className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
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