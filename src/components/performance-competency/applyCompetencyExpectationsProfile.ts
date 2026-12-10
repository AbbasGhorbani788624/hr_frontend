import { api } from "../../lib/api";

/** فعال‌سازی پروفایل پس از ذخیره خطوط — بدون نمایش UI نسخه‌بندی به ادمین. */
export async function applyCompetencyExpectationsProfile(
  companyId: string,
  profileId: string,
): Promise<void> {
  await api.post(
    `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/apply`,
    {},
  );
}