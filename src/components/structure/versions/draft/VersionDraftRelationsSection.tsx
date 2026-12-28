import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import { replaceDraftPositionRelations } from "../../../../lib/orgStructureVersionDraftApi";
import { Button } from "../../../ui/Button";
import { type DraftPosition, type DraftRelation } from "./versionDraftEditorUtils";

export function VersionDraftRelationsSection({
  companyId,
  versionId,
  positions,
  serverRelations,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  positions: DraftPosition[];
  serverRelations: DraftRelation[];
  onMutated: () => Promise<void>;
}) {
  const [rows, setRows] = useState<DraftRelation[]>(serverRelations);
  const [relationsDirty, setRelationsDirty] = useState(false);
  const [parentPick, setParentPick] = useState("");
  const [childPick, setChildPick] = useState("");

  useEffect(() => {
    setRows(serverRelations);
    setRelationsDirty(false);
  }, [versionId]);

  useEffect(() => {
    if (!relationsDirty) {
      setRows(serverRelations);
    }
  }, [serverRelations, relationsDirty]);

  const isDirty = relationsDirty;

  const childHasManager = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (r.status === "ACTIVE" && !r.endDate) {
        map.set(r.childPositionEntityId, r.parentPositionEntityId);
      }
    }
    return map;
  }, [rows]);

  const saveMutation = useMutation({
    mutationFn: () =>
      replaceDraftPositionRelations(
        companyId,
        versionId,
        rows,
      ),
    onSuccess: async (data) => {
      setRows(data.positionRelations);
      setRelationsDirty(false);
      await onMutated();
    },
  });

  const addRelation = () => {
    if (!parentPick || !childPick) {
      return;
    }
    if (parentPick === childPick) {
      window.alert("پست نمی‌تواند مدیر مستقیم خودش باشد.");
      return;
    }
    const parent = positions.find((p) => p.entityId === parentPick);
    const child = positions.find((p) => p.entityId === childPick);
    if (!parent || !child) {
      return;
    }
    if (childHasManager.has(childPick) && childHasManager.get(childPick) !== parentPick) {
      window.alert(
        "این پست فرزند از قبل یک مدیر primary دارد. ابتدا رابطه قبلی را حذف کنید.",
      );
      return;
    }
    if (
      rows.some(
        (r) =>
          r.childPositionEntityId === childPick &&
          r.parentPositionEntityId === parentPick &&
          r.status === "ACTIVE",
      )
    ) {
      window.alert("این رابطه قبلاً ثبت شده است.");
      return;
    }

    const filtered = rows.filter((r) => r.childPositionEntityId !== childPick);
    const today = new Date().toISOString().slice(0, 10);
    setRelationsDirty(true);
    setRows([
      ...filtered,
      {
        entityId: crypto.randomUUID(),
        parentPositionEntityId: parentPick,
        childPositionEntityId: childPick,
        parentPositionTitle: parent.title,
        childPositionTitle: child.title,
        status: "ACTIVE",
        startDate: today,
        endDate: null,
      },
    ]);
    setParentPick("");
    setChildPick("");
  };

  const removeRelation = (entityId: string) => {
    setRelationsDirty(true);
    setRows(rows.filter((r) => r.entityId !== entityId));
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">روابط مدیریتی (خط اصلی)</h3>
      <p className="text-xs text-text-secondary">
        فقط روابط مدیریتی primary در Snapshot ذخیره می‌شوند. هر پست فرزند حداکثر یک مدیر
        مستقیم دارد. پس از ویرایش، «ذخیره روابط» را بزنید.
      </p>

      {isDirty ? (
        <p className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">
          تغییرات روابط ذخیره نشده است.
        </p>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-sm">
          پست مدیر (بالادست)
          <select
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={parentPick}
            onChange={(e) => setParentPick(e.target.value)}
          >
            <option value="">انتخاب کنید</option>
            {positions.map((p) => (
              <option key={p.entityId} value={p.entityId} disabled={p.entityId === childPick}>
                {p.title}
                {p.isManagerial ? " (مدیریتی)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          پست زیردست
          <select
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={childPick}
            onChange={(e) => setChildPick(e.target.value)}
          >
            <option value="">انتخاب کنید</option>
            {positions.map((p) => (
              <option key={p.entityId} value={p.entityId} disabled={p.entityId === parentPick}>
                {p.title}
                {childHasManager.has(p.entityId) ? " — دارای مدیر" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={!parentPick || !childPick || parentPick === childPick}
        onClick={addRelation}
      >
        افزودن به فهرست روابط
      </Button>

      <ul className="divide-y divide-border text-sm">
        {rows.length === 0 ? (
          <li className="py-3 text-text-secondary">هنوز رابطه مدیریتی ثبت نشده است.</li>
        ) : (
          rows.map((r) => (
            <li key={r.entityId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="font-medium text-text-primary">{r.parentPositionTitle}</span>
                <span className="mx-1 text-text-secondary">←</span>
                <span className="font-medium text-text-primary">{r.childPositionTitle}</span>
                <span className="mr-2 text-xs text-primary">(مدیر primary)</span>
              </span>
              <button
                type="button"
                className="text-xs font-semibold text-danger"
                onClick={() => removeRelation(r.entityId)}
              >
                حذف از فهرست
              </button>
            </li>
          ))
        )}
      </ul>

      {saveMutation.isError ? (
        <p className="text-xs text-danger">
          {getApiErrorMessage(saveMutation.error, "ذخیره روابط ناموفق بود.")}
        </p>
      ) : null}

      <Button
        type="button"
        variant="primary"
        disabled={!isDirty || saveMutation.isPending || positions.length === 0}
        onClick={() => saveMutation.mutate()}
      >
        {saveMutation.isPending ? "در حال ذخیره…" : "ذخیره روابط مدیریتی"}
      </Button>
    </section>
  );
}