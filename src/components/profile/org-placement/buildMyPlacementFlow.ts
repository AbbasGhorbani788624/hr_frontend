import type { Edge } from "@xyflow/react";
import type { OrgPlacementData } from "../orgPlacementTypes";
import type { OrgFlowNode } from "./orgPlacementFlowTypes";
import { linkStatusLabel } from "./orgPlacementLabels";

const Y_STEP = 100;
const JOB_OFFSET_X = 220;

export function buildMyPlacementFlow(data: OrgPlacementData): {
  nodes: OrgFlowNode[];
  edges: Edge[];
} {
  const nodes: OrgFlowNode[] = [];
  const edges: Edge[] = [];
  let y = 0;
  const spineX = 0;
  let prevId: string | null = null;

  const pushSpine = (
    id: string,
    kind: OrgFlowNode["data"]["kind"],
    title: string,
    subtitle?: string,
    badge?: string,
    isFocal?: boolean,
    extra?: Partial<OrgFlowNode["data"]>,
  ) => {
    nodes.push({
      id,
      type: "orgCard",
      position: { x: spineX, y },
      data: {
        kind,
        title,
        subtitle,
        badge,
        isFocal,
        ...extra,
      },
    });
    if (prevId) {
      edges.push({
        id: `${prevId}-${id}`,
        source: prevId,
        target: id,
        type: "smoothstep",
      });
    }
    prevId = id;
    y += Y_STEP;
  };

  pushSpine(
    "company",
    "company",
    data.company?.name ?? "شرکت",
    "سازمان",
    "شرکت",
  );

  const path =
    data.department?.pathToRoot.slice().reverse() ??
    [];
  if (path.length === 0) {
    const unitName =
      data.org.position?.workDepartmentName ??
      data.org.position?.structuralDepartmentName;
    pushSpine(
      "dept-fallback",
      "department",
      unitName ?? "واحد سازمانی",
      "مسیر واحد در داده ثبت نشده",
      "واحد",
    );
  } else {
    path.forEach((dept) => {
      const isCurrent = dept.id === data.department?.currentDepartmentId;
      pushSpine(
        `dept-${dept.id}`,
        "department",
        dept.name,
        dept.organizationalLevelTitle ?? dept.code ?? undefined,
        isCurrent ? "واحد شما" : "واحد",
        isCurrent,
        { departmentId: dept.id },
      );
    });
  }

  const positionTitle =
    data.org.position?.positionTitle ??
    data.positionJobLink?.positionTitle ??
    "پست سازمانی";
  pushSpine("position", "position", positionTitle, "پست فعلی", "پست", false, {
    positionId: data.myPositionId,
  });

  const personName = data.employee?.name ?? "کارمند";
  pushSpine(
    "person",
    "person",
    personName,
    data.employee?.employeeCode
      ? `کد: ${data.employee.employeeCode}`
      : "جایگاه فعلی",
    "شما اینجا هستید",
    true,
    { occupantEmployeeId: data.employee?.id ?? null },
  );

  const link = data.positionJobLink;
  const jobTitle =
    link?.jobTitle ?? data.org.job?.jobTitle ?? "شغل مرتبط";
  const jobNodeId = "job";
  nodes.push({
    id: jobNodeId,
    type: "orgCard",
    position: { x: JOB_OFFSET_X, y: y - Y_STEP * 1.5 },
    data: {
      kind: "job",
      title: jobTitle,
      subtitle: linkStatusLabel(link?.linkStatus) ?? "شغل از انتساب کارمند",
      badge: "شغل مرتبط",
    },
  });
  edges.push({
    id: "position-job",
    source: "position",
    target: jobNodeId,
    type: "smoothstep",
    style: { strokeDasharray: "6 4" },
    label: "پیوند سازمان",
    labelStyle: { fontSize: 10, fill: "var(--color-text-secondary)" },
  });

  return { nodes, edges };
}