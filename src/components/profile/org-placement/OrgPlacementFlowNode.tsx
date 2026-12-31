import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Briefcase,
  Building2,
  ChevronDown,
  GitBranch,
  UserRound,
  Users,
} from "lucide-react";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { OrgFlowNodeData } from "./orgPlacementFlowTypes";

const kindIcon = {
  company: Building2,
  department: GitBranch,
  position: Users,
  person: UserRound,
  job: Briefcase,
  manager: UserRound,
  subordinate: UserRound,
} as const;

function OrgPlacementFlowNodeComponent({
  data,
}: NodeProps & { data: OrgFlowNodeData }) {
  const Icon = kindIcon[data.kind] ?? UserRound;

  return (
    <div
      className={`w-[min(100%,13.5rem)] rounded-xl border px-3 py-2.5 text-right shadow-sm ${
        data.isFocal
          ? "border-primary bg-surface-selected ring-2 ring-primary/25"
          : "border-border bg-surface"
      }`}
      dir="rtl"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!size-2 !border-border-strong !bg-border-strong"
      />
      <div className="flex items-start gap-2 gap-x-reverse">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
            data.isFocal ? "bg-primary text-on-status" : "bg-primary-light text-primary"
          }`}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          {data.badge ? (
            <span className="mb-1 inline-block rounded-md bg-surface-hover px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary">
              {data.badge}
            </span>
          ) : null}
          <p className="text-xs font-bold leading-5 text-text-primary">
            {toFarsiNumber(data.title) || "ثبت نشده"}
          </p>
          {data.subtitle ? (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-text-secondary">
              {toFarsiNumber(data.subtitle)}
            </p>
          ) : null}
          {data.collapsible ? (
            <p className="mt-1 flex items-center gap-1 text-[10px] text-primary">
              <ChevronDown
                className={`size-3 transition-transform ${data.collapsed ? "-rotate-90" : ""}`}
                aria-hidden
              />
              {data.collapsed
                ? `باز کردن (${toFarsiNumber(String(data.childCount ?? 0))} زیرمجموعه)`
                : "جمع کردن شاخه"}
            </p>
          ) : null}
        </span>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!size-2 !border-border-strong !bg-border-strong"
      />
    </div>
  );
}

export const OrgPlacementFlowNode = memo(OrgPlacementFlowNodeComponent);