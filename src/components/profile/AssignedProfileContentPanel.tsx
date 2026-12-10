import { LoaderCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { selfAssignedProfileContentQueryOptions } from "./profileInsightsQuery";
import type {
  AssignedProfileContentOwner,
} from "./profileInsightsTypes";

type OwnerScope = AssignedProfileContentOwner["scope"];

const scopeLabels: Record<OwnerScope, string> = {
  DEPARTMENT: "واحد سازمانی",
  POSITION: "پست سازمانی",
  JOB: "شغل",
  EMPLOYEE: "شخص",
};

const sourceLabels = {
  MANAGER: "تعریف‌شده توسط مدیر",
  AI: "تولیدشده توسط هوش مصنوعی",
};

export function AssignedProfileContentPanel({
  kind,
  scope,
  ownerId,
  title,
}: {
  kind: "performance" | "competencies";
  scope?: OwnerScope;
  ownerId?: string;
  title?: string;
}) {
  const query = useQuery(selfAssignedProfileContentQueryOptions());
  const heading =
    title ??
    (kind === "performance" ? "اهداف عملکردی مرتبط" : "شایستگی‌های مرتبط");

  if (query.isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری {heading}…
      </section>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, `بارگذاری ${heading} انجام نشد.`)}
      </p>
    );
  }

  const data = query.data;
  if (!data) return null;

  const visible = (owner: AssignedProfileContentOwner) =>
    (!scope || owner.scope === scope) &&
    (!ownerId || owner.ownerId === ownerId);

  if (kind === "performance") {
    const groups = data.goals.filter(visible);
    const goals = groups.flatMap((group) =>
      group.items.map((item) => ({ ...item, owner: group })),
    );

    return (
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <header>
          <h3 className="font-bold text-text-primary">{heading}</h3>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            اهداف رسمی در این پروفایل فقط برای مشاهده هستند و از بخش مدیریت عملکرد تغییر می‌کنند.
          </p>
        </header>
        {goals.length === 0 ? (
          <p className="text-sm text-text-secondary">
            هدف عملکردی فعالی برای این بخش ثبت نشده است.
          </p>
        ) : (
          <ul className="space-y-3">
            {goals.map(({ owner, ...goal }) => (
              <li key={goal.id} className="rounded-xl border border-border bg-background p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-text-primary">{goal.title}</h4>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-text-secondary">
                    {scopeLabels[owner.scope]} · {owner.ownerName}
                  </span>
                </div>
                {goal.description ? (
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{goal.description}</p>
                ) : null}
                <dl className="mt-2 grid gap-2 text-xs text-text-secondary sm:grid-cols-2">
                  {goal.measurementMethod ? (
                    <div>
                      <dt className="inline">روش سنجش: </dt>
                      <dd className="inline text-text-primary">{goal.measurementMethod}</dd>
                    </div>
                  ) : null}
                  {goal.targetValue ? (
                    <div>
                      <dt className="inline">هدف: </dt>
                      <dd className="inline text-text-primary">
                        {toFarsiNumber(goal.targetValue)} {goal.unit ?? ""}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const groups = data.competencies
    .map((sourceGroup) => ({
      ...sourceGroup,
      owners: sourceGroup.owners.filter(visible),
    }))
    .filter((sourceGroup) => sourceGroup.owners.length > 0);

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <header>
        <h3 className="font-bold text-text-primary">{heading}</h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          منابع مدیر و هوش مصنوعی مستقل هستند؛ این اطلاعات فقط خواندنی‌اند.
        </p>
      </header>
      {groups.map((sourceGroup) => {
        const items = sourceGroup.owners.flatMap((owner) =>
          owner.items.map((item) => ({ ...item, owner })),
        );
        return (
          <section key={sourceGroup.source} className="space-y-3">
            <h4 className="text-sm font-semibold text-text-primary">
              {sourceLabels[sourceGroup.source]}
            </h4>
            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-3 text-sm text-text-secondary">
                {sourceGroup.source === "AI"
                  ? "هنوز خروجی فعال هوش مصنوعی برای این بخش وجود ندارد."
                  : "شایستگی فعالی برای این بخش ثبت نشده است."}
              </p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map(({ owner, ...item }) => (
                  <li key={item.id} className="rounded-xl border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="text-sm font-semibold text-text-primary">{item.title}</h5>
                      <span className="text-[10px] text-text-secondary">
                        {scopeLabels[owner.scope]} · {owner.ownerName}
                      </span>
                    </div>
                    {item.description ? (
                      <p className="mt-2 text-xs leading-5 text-text-secondary">{item.description}</p>
                    ) : null}
                    <dl className="mt-2 grid gap-1 text-xs text-text-secondary sm:grid-cols-2">
                      {item.level ? (
                        <div>
                          <dt className="inline">سطح مورد انتظار: </dt>
                          <dd className="inline text-text-primary">
                            {item.level.title} ({toFarsiNumber(String(item.level.rank))})
                          </dd>
                        </div>
                      ) : null}
                      {item.importance ? (
                        <div>
                          <dt className="inline">اهمیت: </dt>
                          <dd className="inline text-text-primary">{item.importance}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </section>
  );
}
