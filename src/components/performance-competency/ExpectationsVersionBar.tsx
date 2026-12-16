import { Select } from "../ui/Select";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { formatPersianDate } from "../../utils/persianDate";
import {
  createProfileBody,
  entityProfilesQueryKey,
} from "./entityProfileApi";
import { DRAFT_SAVED_USER_MESSAGE } from "./expectationsVersionMessages";
import {
  expectationsPublishCopy,
  profileViewLabelForScope,
} from "./expectationsScopeCopy";
import { useWorkingProfile } from "./EntityProfileVersionPanel";
import type { OrgScope } from "./types";

type ExpectationsVersionBarProps = {
  companyId: string;
  scope: OrgScope;
  entityId: string;
  profileId: string;
  onProfileIdChange: (id: string) => void;
  onError: (message: string) => void;
  onApplied: () => void;
};

export function ExpectationsVersionBar({
  companyId,
  scope,
  entityId,
  profileId,
  onProfileIdChange,
  onError,
  onApplied,
}: ExpectationsVersionBarProps) {
  const copy = expectationsPublishCopy(scope);
  const isCompany = scope === "COMPANY";
  const queryClient = useQueryClient();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const entityKey = scope === "COMPANY" ? companyId : entityId;

  const { profilesQuery, workingProfile, canEditProfile } = useWorkingProfile(
    companyId,
    scope,
    entityKey,
    profileId,
  );

  const activeProfile = profilesQuery.data?.find((p) => p.status === "ACTIVE");
  const editableProfile = profilesQuery.data?.find((p) =>
    ["DRAFT", "PENDING_APPROVAL"].includes(p.status),
  );

  useEffect(() => {
    if (!profilesQuery.data?.length || profileId) return;
    const preferred =
      editableProfile ?? activeProfile ?? profilesQuery.data[0];
    if (preferred) onProfileIdChange(preferred.id);
  }, [
    profilesQuery.data,
    profileId,
    editableProfile,
    activeProfile,
    onProfileIdChange,
  ]);

  const createDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ success: true; data: { id: string } }>(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
        createProfileBody(scope, entityKey),
      );
      return res.data.data.id;
    },
    onSuccess: async (id) => {
      onProfileIdChange(id);
      await queryClient.invalidateQueries({
        queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
      });
    },
    onError: (e) =>
      onError(getApiErrorMessage(e, "شروع ویرایش ناموفق بود.")),
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("no-profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/apply`,
        {},
      );
    },
    onSuccess: async () => {
      toast.success(copy.applySuccess);
      await queryClient.invalidateQueries({
        queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
      });
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      onApplied();
    },
    onError: (e) => onError(getApiErrorMessage(e, copy.applyError)),
  });

  const submitCompetencyMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("no-profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/competency-section/submit`,
      );
    },
    onSuccess: async () => {
      toast.success("بخش شایستگی برای تأیید ثبت شد.");
      await queryClient.invalidateQueries({
        queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
      });
      onApplied();
    },
    onError: (e) =>
      onError(getApiErrorMessage(e, "ارسال برای تأیید ناموفق بود.")),
  });

  const handleSaveDraft = async () => {
    try {
      if (!editableProfile && !workingProfile) {
        await createDraftMutation.mutateAsync();
      } else if (
        workingProfile &&
        !["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status)
      ) {
        await createDraftMutation.mutateAsync();
      }
      toast.success(DRAFT_SAVED_USER_MESSAGE);
    } catch {
      /* onError handled */
    }
  };

  const handleApply = () => {
    if (!workingProfile?.id || !canEditProfile) {
      onError(
        isCompany
          ? "ابتدا ویرایش را شروع کنید و تغییرات را ذخیره کنید، سپس ثبت انتظارات این منبع را بزنید."
          : "ابتدا ویرایش را شروع کنید، تغییرات را ذخیره کنید، سپس اعمال را بزنید.",
      );
      return;
    }
    if (!window.confirm(copy.applyConfirm)) return;
    applyMutation.mutate();
  };

  if (profilesQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border bg-background/40 p-4 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin text-primary" />
        در حال بارگذاری…
      </div>
    );
  }

  const showWorkflow =
    !isCompany ||
    !activeProfile ||
    Boolean(editableProfile) ||
    canEditProfile;

  if (isCompany && !showWorkflow) {
    return (
      <p className="text-xs text-text-secondary">{copy.sectionHint}</p>
    );
  }

  const publishedStatus = activeProfile
    ? copy.publishedLabel
    : copy.unpublishedLabel;

  const editStatus = editableProfile
    ? copy.editingLabel
    : activeProfile
      ? copy.editingHintActive
      : copy.editingHintEmpty;

  const lastChange =
    activeProfile?.activatedAt ??
    workingProfile?.activatedAt ??
    workingProfile?.approvedAt ??
    workingProfile?.createdAt;

  const actionRow = (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        onClick={() => void handleSaveDraft()}
        disabled={createDraftMutation.isPending}
        className="h-10 rounded-xl border border-border bg-surface px-4 text-sm"
      >
        ذخیره پیش‌نویس
      </Button>
      <Button
        type="button"
        onClick={handleApply}
        disabled={applyMutation.isPending || !canEditProfile}
        className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
      >
        {copy.applyButton}
      </Button>
      {!editableProfile && activeProfile ? (
        <Button
          type="button"
          onClick={() => void createDraftMutation.mutate()}
          disabled={createDraftMutation.isPending}
          className="h-10 rounded-xl border border-primary/40 px-4 text-sm text-primary"
        >
          شروع ویرایش
        </Button>
      ) : null}
    </div>
  );

  if (isCompany) {
    return (
      <div className="space-y-3 rounded-xl border border-border/80 bg-background/30 p-3">
        <p className="text-xs text-text-secondary">{copy.sectionHint}</p>
        {editableProfile || !activeProfile ? (
          <p className="text-sm text-amber-800 dark:text-amber-400">
            {editStatus}
          </p>
        ) : null}
        {(editableProfile || canEditProfile || !activeProfile) && actionRow}
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-background/50 p-4 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-text-primary">{copy.sectionTitle}</h3>
        <p className="mt-1 text-xs text-text-secondary">{copy.sectionHint}</p>
      </div>

      <div className="space-y-2 text-sm">
        <p
          className={
            activeProfile
              ? "text-text-primary"
              : "text-amber-700 dark:text-amber-400"
          }
        >
          {publishedStatus}
        </p>
        <p className="text-text-secondary">{editStatus}</p>
      </div>

      {lastChange ? (
        <p className="text-xs text-text-secondary">
          آخرین تغییر:{" "}
          {formatPersianDate(lastChange.slice(0, 10)) || lastChange}
        </p>
      ) : null}

      {actionRow}

      <div>
        <Button
          type="button"
          className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary"
          onClick={() => setAdvancedOpen((v) => !v)}
        >
          <ChevronDown
            className={`size-4 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
          />
          عملیات پیشرفته
        </Button>
        {advancedOpen ? (
          <div className="mt-2 space-y-2 border-t border-border pt-2">
            <p className="text-xs text-text-secondary">{copy.advancedApplyHint}</p>
            <Button
              type="button"
              disabled={submitCompetencyMutation.isPending || !canEditProfile}
              onClick={() => submitCompetencyMutation.mutate()}
              className="h-9 rounded-lg border border-border px-3 text-xs"
            >
              علامت‌گذاری بخش شایستگی: در انتظار تأیید
            </Button>
            {profilesQuery.data && profilesQuery.data.length > 1 ? (
              <label className="block text-xs">
                <span className="text-text-secondary">نمای دیگر (ادمین)</span>
                <Select
                  value={workingProfile?.id ?? ""}
                  onChange={(e) => onProfileIdChange(e.target.value)}
                  className="mt-1 h-9 w-full max-w-md rounded-lg border border-border px-2 text-sm"
                >
                  {profilesQuery.data.map((p) => (
                    <option key={p.id} value={p.id}>
                      {profileViewLabelForScope(scope, p.status)}
                    </option>
                  ))}
                </Select>
              </label>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}