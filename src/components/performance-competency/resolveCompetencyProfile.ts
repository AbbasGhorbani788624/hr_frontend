import { api } from "../../lib/api";
import { applyCompetencyExpectationsProfile } from "./applyCompetencyExpectationsProfile";
import {
  createProfileBody,
  listProfilesParams,
} from "./entityProfileApi";
import { buildCompetencyLinePayload } from "./competencyLineApi";
import type { EntityProfileSummary, JunctionCompetencyLine, OrgScope } from "./types";

/** پروفایل قابل نوشتن؛ پس از PUT در صورت needsApply فعال‌سازی خودکار. */
export async function resolveProfileForCompetencyMutation(
  companyId: string,
  scope: OrgScope,
  ownerId: string,
): Promise<{ profileId: string; needsApply: boolean }> {
  const { profileId, profile } = await resolveProfileForCompetencyWrite(
    companyId,
    scope,
    ownerId,
  );
  return {
    profileId,
    needsApply: profile.status !== "ACTIVE",
  };
}

export async function publishCompetencyProfileIfNeeded(
  companyId: string,
  profileId: string,
  needsApply: boolean,
): Promise<void> {
  if (!needsApply) return;
  await applyCompetencyExpectationsProfile(companyId, profileId);
}

/** Draft-first profile; if only ACTIVE exists, new draft is seeded from active lines. */
export async function resolveProfileForCompetencyWrite(
  companyId: string,
  scope: OrgScope,
  ownerId: string,
): Promise<{ profileId: string; profile: EntityProfileSummary }> {
  const entityKey = scope === "COMPANY" ? companyId : ownerId;
  const profiles = (
    await api.get<{ success: true; data: EntityProfileSummary[] }>(
      `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
      { params: listProfilesParams(scope, entityKey) },
    )
  ).data.data;

  const editable = profiles.find((p) =>
    ["DRAFT", "PENDING_APPROVAL"].includes(p.status),
  );
  if (editable) {
    return { profileId: editable.id, profile: editable };
  }

  const active = profiles.find((p) => p.status === "ACTIVE");

  const created = await api.post<{ success: true; data: { id: string; version: number } }>(
    `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
    createProfileBody(scope, entityKey),
  );

  const profile: EntityProfileSummary = {
    id: created.data.data.id,
    version: created.data.data.version ?? 1,
    status: "DRAFT",
    activatedAt: null,
  };

  if (active) {
    const activeLines = (
      await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(active.id)}/competency-lines`,
      )
    ).data.data;

    const toCopy = activeLines.filter(
      (l) => l.status === "ACTIVE" || l.status === "DRAFT",
    );

    if (toCopy.length > 0) {
      await api.put(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profile.id)}/competency-lines`,
        {
          competencies: toCopy.map((l) => buildCompetencyLinePayload(scope, l)),
        },
      );
    }
  }

  return { profileId: profile.id, profile };
}