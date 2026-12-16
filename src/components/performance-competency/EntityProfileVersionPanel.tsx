import { Select } from "../ui/Select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  createProfileBody,
  entityProfilesQueryKey,
  listProfilesParams,
} from "./entityProfileApi";
import { profileStatusLabel } from "./labels";
import type { EntityProfileSummary, OrgScope } from "./types";

type EntityProfileVersionPanelProps = {
  companyId: string;
  scope: OrgScope;
  entityId: string;
  profileId: string;
  onProfileIdChange: (id: string) => void;
  onError: (message: string) => void;
};

export function EntityProfileVersionPanel({
  companyId,
  scope,
  entityId,
  profileId,
  onProfileIdChange,
  onError,
}: EntityProfileVersionPanelProps) {
  const queryClient = useQueryClient();
  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const profilesEnabled =
    Boolean(companyId) && (scope === "COMPANY" || Boolean(entityId));

  const profilesQuery = useQuery({
    queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
    enabled: profilesEnabled,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: EntityProfileSummary[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
          { params: listProfilesParams(scope, entityKey) },
        )
      ).data.data,
  });

  const activeProfile = profilesQuery.data?.find((p) => p.status === "ACTIVE");
  const workingProfile =
    profilesQuery.data?.find((p) => p.id === profileId) ??
    profilesQuery.data?.find((p) =>
      ["DRAFT", "PENDING_APPROVAL"].includes(p.status),
    ) ??
    profilesQuery.data?.[0];

  const createDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ success: true; data: { id: string } }>(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
        createProfileBody(scope, entityKey),
      );
      return res.data.data.id;
    },
    onSuccess: async (id) => {
      toast.success("نسخه پیش‌نویس پروفایل ایجاد شد.");
      onProfileIdChange(id);
      await queryClient.invalidateQueries({
        queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
      });
    },
    onError: (error) =>
      onError(getApiErrorMessage(error, "ایجاد نسخه پیش‌نویس ممکن نشد.")),
  });

  if (!profilesEnabled) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
      <h3 className="text-sm font-bold text-text-primary">نسخه پروفایل سازمانی</h3>
      {profilesQuery.isLoading ? (
        <LoaderCircle className="size-5 animate-spin text-primary" />
      ) : (
        <>
          {activeProfile ? (
            <p className="text-xs text-success">
              نسخه فعال: {toFarsiNumber(String(activeProfile.version))} —{" "}
              {profileStatusLabel[activeProfile.status] ?? activeProfile.status}
            </p>
          ) : (
            <p className="text-xs text-text-secondary">
              هنوز نسخهٔ فعالی برای این موجودیت ثبت نشده است.
            </p>
          )}

          {profilesQuery.data && profilesQuery.data.length > 1 ? (
            <label className="block space-y-1 text-sm">
              <span className="text-text-secondary">مشاهده / ویرایش نسخه</span>
              <Select
                value={workingProfile?.id ?? ""}
                onChange={(event) => onProfileIdChange(event.target.value)}
                className="h-10 w-full max-w-md rounded-xl border border-border bg-background px-3 text-sm"
              >
                {profilesQuery.data.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    نسخه {toFarsiNumber(String(profile.version))} —{" "}
                    {profileStatusLabel[profile.status] ?? profile.status}
                  </option>
                ))}
              </Select>
            </label>
          ) : workingProfile ? (
            <p className="text-sm text-text-primary">
              در حال کار روی نسخه {toFarsiNumber(String(workingProfile.version))}{" "}
              <span className="rounded-lg bg-background px-2 py-0.5 text-xs text-text-secondary">
                {profileStatusLabel[workingProfile.status] ?? workingProfile.status}
              </span>
            </p>
          ) : (
            <Button
              type="button"
              onClick={() => void createDraftMutation.mutate()}
              disabled={createDraftMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              ایجاد نسخه پیش‌نویس
            </Button>
          )}

          {workingProfile &&
          !["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status) ? (
            <Button
              type="button"
              onClick={() => void createDraftMutation.mutate()}
              disabled={createDraftMutation.isPending}
              className="h-10 rounded-xl border border-primary/40 px-4 text-sm text-primary"
            >
              نسخه پیش‌نویس جدید
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}

export function useWorkingProfile(
  companyId: string,
  scope: OrgScope,
  entityId: string,
  profileId: string,
) {
  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const profilesQuery = useQuery({
    queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
    enabled:
      Boolean(companyId) && (scope === "COMPANY" || Boolean(entityId)),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: EntityProfileSummary[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
          { params: listProfilesParams(scope, entityKey) },
        )
      ).data.data,
  });

  const workingProfile =
    profilesQuery.data?.find((p) => p.id === profileId) ??
    profilesQuery.data?.find((p) =>
      ["DRAFT", "PENDING_APPROVAL"].includes(p.status),
    ) ??
    profilesQuery.data?.[0];

  const canEditProfile = Boolean(
    workingProfile &&
      ["DRAFT", "PENDING_APPROVAL"].includes(workingProfile.status),
  );

  return { profilesQuery, workingProfile, canEditProfile, entityKey };
}