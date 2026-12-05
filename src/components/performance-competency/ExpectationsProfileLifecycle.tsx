import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";

type ExpectationsProfileLifecycleProps = {
  companyId: string;
  section: "performance" | "competency";
  workingProfileId: string | undefined;
  workingProfileStatus: string | undefined;
  canEdit: boolean;
  onSuccess: () => void;
  onError: (message: string) => void;
};

export function ExpectationsProfileLifecycle({
  companyId,
  section,
  workingProfileId,
  workingProfileStatus,
  canEdit,
  onSuccess,
  onError,
}: ExpectationsProfileLifecycleProps) {
  const queryClient = useQueryClient();

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfileId) throw new Error("no-profile");
      const path =
        section === "competency"
          ? "competency-section/submit"
          : "performance-section/submit";
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfileId)}/${path}`,
      );
    },
    onSuccess: async () => {
      toast.success("برای تأیید ارسال شد.");
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      onSuccess();
    },
    onError: (e) => onError(getApiErrorMessage(e, "ارسال ناموفق بود.")),
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfileId) throw new Error("no-profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfileId)}/apply`,
        {},
      );
    },
    onSuccess: async () => {
      toast.success("نسخه فعال شد و انتظارات برای کارکنان اعمال می‌شود.");
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      onSuccess();
    },
    onError: (e) => onError(getApiErrorMessage(e, "فعال‌سازی ناموفق بود.")),
  });

  if (!workingProfileId || !canEdit) {
    return (
      <p className="text-xs text-text-secondary">
        {workingProfileStatus === "ACTIVE"
          ? "نسخهٔ فعال است. برای تغییر، «نسخه پیش‌نویس جدید» بسازید."
          : "تغییرات روی پیش‌نویس ذخیره می‌شوند تا زمان تأیید و فعال‌سازی."}
      </p>
    );
  }

  const handleApply = () => {
    const ok = window.confirm(
      "نسخه فعال شود؟ پس از فعال‌سازی، این انتظارات برای محاسبهٔ پروفایل کارکنان استفاده می‌شوند.",
    );
    if (ok) applyMutation.mutate();
  };

  return (
    <div className="flex flex-wrap gap-2">
      {section === "competency" ? (
        <Button
          type="button"
          onClick={() => submitMutation.mutate()}
          disabled={submitMutation.isPending}
          className="h-9 rounded-lg border border-border px-3 text-xs"
        >
          ارسال بخش شایستگی برای تأیید
        </Button>
      ) : null}
      <Button
        type="button"
        onClick={handleApply}
        disabled={applyMutation.isPending}
        className="h-9 rounded-lg bg-primary px-3 text-xs text-white"
      >
        فعال‌سازی نسخه
      </Button>
    </div>
  );
}