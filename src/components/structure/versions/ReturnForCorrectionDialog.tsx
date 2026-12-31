import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../../lib/api";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";

export function ReturnForCorrectionDialog({
  companyId,
  version,
  open,
  onClose,
  onSuccess,
}: {
  companyId: string;
  version: OrgStructureVersionMeta;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
    }
  }, [open, version.id]);

  const mutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/return-for-correction`,
          { correctionReason: reason.trim() },
        )
      ).data.data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      setReason("");
      onSuccess();
      onClose();
    },
  });

  return (
    <Modal
      isOpen={open}
      title="بازگرداندن نسخه برای اصلاح"
      description="تأیید قبلی در تاریخچه حفظ می‌شود؛ پس از اصلاح، تأیید مجدد لازم است."
      size="sm"
      onClose={onClose}
      closeDisabled={mutation.isPending}
      footer={
        <>
          <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>
            انصراف
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!reason.trim() || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "در حال بازگرداندن…" : "نسخه برای اصلاح بازگردانده شود"}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-6 text-text-secondary">
        این نسخه قبلاً تأیید شده است. با بازگرداندن آن برای اصلاح، تأیید قبلی دیگر مبنای انتشار
        نخواهد بود.
      </p>
      <label className="mt-4 block text-sm font-medium text-text-primary">
        دلیل بازگرداندن برای اصلاح
        <textarea
          className="mt-2 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="توضیح دهید چه مشکلی باید اصلاح شود..."
          disabled={mutation.isPending}
        />
      </label>
      {mutation.isError ? (
        <p className="mt-2 text-sm text-danger" role="alert">
          {getApiErrorMessage(mutation.error, "بازگرداندن برای اصلاح ناموفق بود.")}
        </p>
      ) : null}
    </Modal>
  );
}