import { api } from "../../lib/api";
import { applyCompetencyExpectationsProfile } from "./applyCompetencyExpectationsProfile";
import {
  createProfileBody,
  listProfilesParams,
} from "./entityProfileApi";
import type { EntityProfileSummary, OrgScope } from "./types";

async function listOwnerProfiles(
  companyId: string,
  scope: OrgScope,
  entityKey: string,
) {
  return (
    await api.get<{ success: true; data: EntityProfileSummary[] }>(
      `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
      { params: listProfilesParams(scope, entityKey) },
    )
  ).data.data;
}

/** پروفایلی که باید برای افزودن هدف نوشته شود (فعال؛ وگرنه پیش‌نویس + اعمال پس از ذخیره). */
export async function resolveProfileForGoalMutation(
  companyId: string,
  scope: OrgScope,
  ownerId: string,
): Promise<{ profileId: string; needsApply: boolean }> {
  const entityKey = scope === "COMPANY" ? companyId : ownerId;
  const profiles = await listOwnerProfiles(companyId, scope, entityKey);

  const active = profiles.find((p) => p.status === "ACTIVE");
  if (active) {
    return { profileId: active.id, needsApply: false };
  }

  const editable = profiles.find((p) =>
    ["DRAFT", "PENDING_APPROVAL"].includes(p.status),
  );
  if (editable) {
    return { profileId: editable.id, needsApply: true };
  }

  const created = await api.post<{ success: true; data: { id: string } }>(
    `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
    createProfileBody(scope, entityKey),
  );

  return { profileId: created.data.data.id, needsApply: true };
}

export async function publishGoalsProfileIfNeeded(
  companyId: string,
  profileId: string,
  needsApply: boolean,
): Promise<void> {
  if (!needsApply) return;
  await applyCompetencyExpectationsProfile(companyId, profileId);
}

/** @deprecated Use resolveProfileForGoalMutation */
export async function resolveProfileForGoalWrite(
  companyId: string,
  scope: OrgScope,
  ownerId: string,
): Promise<{ profileId: string; profile: EntityProfileSummary }> {
  const { profileId, needsApply } = await resolveProfileForGoalMutation(
    companyId,
    scope,
    ownerId,
  );
  if (needsApply) {
    await publishGoalsProfileIfNeeded(companyId, profileId, true);
  }
  const entityKey = scope === "COMPANY" ? companyId : ownerId;
  const profiles = await listOwnerProfiles(companyId, scope, entityKey);
  const profile =
    profiles.find((p) => p.id === profileId) ?? profiles[0] ?? {
      id: profileId,
      version: 1,
      status: "ACTIVE",
      activatedAt: null,
    };
  return { profileId, profile };
}