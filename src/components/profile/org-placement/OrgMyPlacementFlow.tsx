import { useMemo } from "react";
import type { OrgPlacementData } from "../orgPlacementTypes";
import { buildMyPlacementFlow } from "./buildMyPlacementFlow";
import { OrgPlacementFlowCanvas } from "./OrgPlacementFlowCanvas";

export function OrgMyPlacementFlow({ data }: { data: OrgPlacementData }) {
  const { nodes, edges } = useMemo(() => buildMyPlacementFlow(data), [data]);

  return (
    <OrgPlacementFlowCanvas
      nodes={nodes}
      edges={edges}
      emptyMessage="انتساب فعالی برای نمایش جایگاه ثبت نشده است."
      focalEmployeeId={data.employee?.id ?? null}
    />
  );
}