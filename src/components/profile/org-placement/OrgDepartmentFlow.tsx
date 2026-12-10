import { useCallback, useMemo, useState } from "react";
import type { OrgPlacementData } from "../orgPlacementTypes";
import {
  buildDepartmentFlow,
  departmentChildrenCollapseId,
} from "./buildDepartmentFlow";
import { OrgPlacementFlowCanvas } from "./OrgPlacementFlowCanvas";

export function OrgDepartmentFlow({ data }: { data: OrgPlacementData }) {
  const currentId = data.department?.currentDepartmentId;
  const [collapsed, setCollapsed] = useState(() =>
    currentId
      ? new Set<string>([departmentChildrenCollapseId(currentId)])
      : new Set<string>(),
  );

  const toggleCollapse = useCallback((nodeId: string) => {
    const deptId = data.department?.currentDepartmentId;
    if (!deptId) {
      return;
    }
    const collapseKey = departmentChildrenCollapseId(deptId);
    if (nodeId !== `dept-${deptId}`) {
      return;
    }
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(collapseKey)) {
        next.delete(collapseKey);
      } else {
        next.add(collapseKey);
      }
      return next;
    });
  }, [data.department?.currentDepartmentId]);

  const { nodes, edges } = useMemo(
    () => buildDepartmentFlow(data, collapsed),
    [data, collapsed],
  );

  if (!data.department) {
    return (
      <p className="text-sm text-text-secondary">
        واحد سازمانی برای انتساب فعلی شما مشخص نشده است.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <OrgPlacementFlowCanvas
        nodes={nodes}
        edges={edges}
        onToggleCollapse={toggleCollapse}
        focalEmployeeId={data.employee?.id ?? null}
      />
      <p className="text-xs leading-5 text-text-secondary">
        سلسله‌مراتب واحدها فقط بر اساس{" "}
        <span className="font-medium text-text-primary">parentId</span> است. هم‌سطح‌ها
        و زیرواحدهای مستقیم واحد شما نمایش داده می‌شوند؛ زیرشاخه‌های عمیق‌تر هر
        واحد هم‌سطح در این نما نیستند.
      </p>
    </div>
  );
}