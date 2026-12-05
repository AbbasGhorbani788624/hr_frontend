import type { Node } from "@xyflow/react";

export type OrgFlowNodeKind =
  | "company"
  | "department"
  | "position"
  | "person"
  | "job"
  | "manager"
  | "subordinate";

export type OrgFlowNodeData = {
  kind: OrgFlowNodeKind;
  title: string;
  subtitle?: string;
  badge?: string;
  isFocal?: boolean;
  occupantEmployeeId?: string | null;
  positionId?: string | null;
  departmentId?: string | null;
  collapsible?: boolean;
  collapsed?: boolean;
  childCount?: number;
  details?: { label: string; value: string }[];
};

export type OrgFlowNode = Node<OrgFlowNodeData, "orgCard">;