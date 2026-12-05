import { useCallback, useMemo, useState } from "react";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { OrgPlacementData } from "../orgPlacementTypes";
import { buildReportingFlow } from "./buildReportingFlow";
import { OrgPlacementFlowCanvas } from "./OrgPlacementFlowCanvas";

export function OrgReportingFlow({
  data,
  adminEmployeeLinks,
  initialCollapsed,
}: {
  data: OrgPlacementData;
  adminEmployeeLinks?: boolean;
  initialCollapsed?: Set<string>;
}) {
  const [collapsed, setCollapsed] = useState(
    () => new Set(initialCollapsed ?? []),
  );

  const toggleCollapse = useCallback((nodeId: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const { nodes, edges } = useMemo(
    () => buildReportingFlow(data, collapsed),
    [data, collapsed],
  );

  const maxDepth = data.subordinateTreeMeta?.maxDepth ?? 6;
  const hasManagers = data.managerChain.length > 0;
  const hasSubs = data.subordinateTree.length > 0;

  return (
    <div className="space-y-3">
      {!hasManagers && !hasSubs ? (
        <p className="text-sm text-text-secondary">
          مدیر بالادستی یا زیرمجموعه‌ای برای پست فعلی شما در روابط مدیریتی ثبت نشده
          است.
        </p>
      ) : null}
      <OrgPlacementFlowCanvas
        nodes={nodes}
        edges={edges}
        emptyMessage="روابط مدیریتی معتبری برای نمایش وجود ندارد."
        onToggleCollapse={toggleCollapse}
        adminEmployeeLinks={adminEmployeeLinks}
        focalEmployeeId={data.employee?.id ?? null}
      />
      <p className="text-xs leading-5 text-text-secondary">
        روابط فقط از{" "}
        <span className="font-medium text-text-primary">PositionRelation</span> و
        انتساب‌های فعال استخراج شده‌اند. برای جلوگیری از پیچیدگی، نمایش
        زیرمجموعه‌ها حداکثر{" "}
        {toFarsiNumber(String(maxDepth))} سطح است — برای جزئیات روی گره‌های
        دارای زیرمجموعه کلیک کنید تا شاخه باز یا جمع شود.
      </p>
    </div>
  );
}
