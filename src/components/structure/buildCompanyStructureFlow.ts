import type { Edge } from "@xyflow/react";
import type { OrgFlowNode } from "../profile/org-placement/orgPlacementFlowTypes";

type Department = {
  id: string;
  name: string;
  parent: { id: string; name: string } | null;
};

type Position = {
  id: string;
  title: string;
  positionCode: string;
  department: { id: string; name: string } | null;
  occupants: { employeeId: string; name: string }[];
  occupantCount: number;
};

type PositionRelation = {
  parentPositionId: string;
  childPositionId: string;
};

type Job = { id: string; title: string };
type PositionJobLink = { positionId: string; jobId: string };
type Employee = {
  id: string;
  employeeCode: string | null;
  person: { firstName: string; lastName: string };
};

export function buildCompanyStructureFlow({
  companyName,
  departments,
  positions,
  positionRelations,
  jobs,
  positionJobLinks,
  employees,
}: {
  companyName: string;
  departments: Department[];
  positions: Position[];
  positionRelations: PositionRelation[];
  jobs: Job[];
  positionJobLinks: PositionJobLink[];
  employees: Employee[];
}): { nodes: OrgFlowNode[]; edges: Edge[] } {
  const nodes: OrgFlowNode[] = [];
  const edges: Edge[] = [];
  const departmentById = new Map(departments.map((dept) => [dept.id, dept]));
  const positionById = new Map(positions.map((position) => [position.id, position]));
  const jobById = new Map(jobs.map((job) => [job.id, job]));

  const rootId = "company-root";
  nodes.push({
    id: rootId,
    type: "orgCard",
    position: { x: 0, y: 0 },
    data: {
      kind: "company",
      title: companyName || "شرکت",
      subtitle: "نمای کامل ساختار سازمانی",
      badge: "مدیر شرکت",
      isFocal: true,
    },
  });

  const departmentDepth = (department: Department) => {
    let depth = 0;
    let parentId = department.parent?.id;
    const visited = new Set([department.id]);
    while (parentId && departmentById.has(parentId) && !visited.has(parentId)) {
      visited.add(parentId);
      depth += 1;
      parentId = departmentById.get(parentId)?.parent?.id;
    }
    return depth;
  };
  const orderedDepartments = [...departments].sort(
    (a, b) =>
      departmentDepth(a) - departmentDepth(b) ||
      a.name.localeCompare(b.name, "fa"),
  );
  const departmentX = (depth: number) => 340 + depth * 260;
  const departmentY = new Map(
    orderedDepartments.map((department, index) => [department.id, index * 130]),
  );

  orderedDepartments.forEach((department) => {
    const parentId = department.parent?.id;
    const hasParent = Boolean(parentId && departmentById.has(parentId));
    const depth = departmentDepth(department);
    nodes.push({
      id: `department-${department.id}`,
      type: "orgCard",
      position: {
        x: departmentX(depth),
        y: departmentY.get(department.id) ?? 0,
      },
      data: {
        kind: "department",
        title: department.name,
        badge: depth === 0 ? "واحد ریشه" : `سطح ${depth + 1}`,
        departmentId: department.id,
        details: [
          { label: "شناسه واحد", value: department.id },
          { label: "والد", value: hasParent ? departmentById.get(parentId!)!.name : "ریشه" },
        ],
      },
    });
    const source = hasParent ? `department-${parentId}` : rootId;
    edges.push({
      id: `${source}-department-${department.id}`,
      source,
      target: `department-${department.id}`,
      type: "smoothstep",
    });
  });

  const positionX = 340 + (Math.max(0, ...orderedDepartments.map(departmentDepth)) + 1) * 260;
  const positionY = new Map(
    [...positions]
      .sort((a, b) => a.title.localeCompare(b.title, "fa"))
      .map((position, index) => [position.id, index * 130]),
  );
  positions.forEach((position) => {
    nodes.push({
      id: `position-${position.id}`,
      type: "orgCard",
      position: { x: positionX, y: positionY.get(position.id) ?? 0 },
      data: {
        kind: "position",
        title: position.title,
        subtitle: position.department?.name ?? "بدون واحد ساختاری",
        badge: position.occupantCount === 0 ? "پست خالی" : "پست سازمانی",
        positionId: position.id,
        details: [
          { label: "کد پست", value: position.positionCode || "—" },
          { label: "واحد", value: position.department?.name ?? "بدون واحد ساختاری" },
          { label: "متصدیان فعال", value: position.occupants.map((occupant) => occupant.name).join("، ") || "ندارد" },
        ],
      },
    });
    if (position.department && departmentById.has(position.department.id)) {
      edges.push({
        id: `department-${position.department.id}-position-${position.id}`,
        source: `department-${position.department.id}`,
        target: `position-${position.id}`,
        type: "smoothstep",
      });
    }
  });

  const relatedChildren = new Set(
    positionRelations.map((relation) => relation.childPositionId),
  );
  positionRelations.forEach((relation) => {
    if (!positionById.has(relation.parentPositionId) || !positionById.has(relation.childPositionId)) {
      return;
    }
    edges.push({
      id: `position-relation-${relation.parentPositionId}-${relation.childPositionId}`,
      source: `position-${relation.parentPositionId}`,
      target: `position-${relation.childPositionId}`,
      type: "smoothstep",
      style: { strokeDasharray: "5 4" },
    });
  });
  positions.forEach((position) => {
    if (
      !position.department &&
      !relatedChildren.has(position.id)
    ) {
      edges.push({
        id: `${rootId}-position-${position.id}`,
        source: rootId,
        target: `position-${position.id}`,
        type: "smoothstep",
      });
    }
  });

  const activeJobLinks = positionJobLinks.filter(
    (link) => positionById.has(link.positionId) && jobById.has(link.jobId),
  );
  const linkedJobIds = new Set(activeJobLinks.map((link) => link.jobId));
  const jobX = positionX + 340;
  const jobY = new Map(
    [...jobs]
      .sort((a, b) => a.title.localeCompare(b.title, "fa"))
      .map((job, index) => [job.id, index * 130]),
  );
  jobs.forEach((job) => {
    nodes.push({
      id: `job-${job.id}`,
      type: "orgCard",
      position: { x: jobX, y: jobY.get(job.id) ?? 0 },
      data: {
        kind: "job",
        title: job.title,
        badge: "شغل",
        details: [{ label: "شناسه شغل", value: job.id }],
      },
    });
    if (!linkedJobIds.has(job.id)) {
      edges.push({
        id: `${rootId}-job-${job.id}`,
        source: rootId,
        target: `job-${job.id}`,
        type: "smoothstep",
      });
    }
  });
  activeJobLinks.forEach((link) => {
    edges.push({
      id: `position-job-${link.positionId}-${link.jobId}`,
      source: `position-${link.positionId}`,
      target: `job-${link.jobId}`,
      type: "smoothstep",
      style: { stroke: "var(--app-primary)" },
    });
  });

  const employeeById = new Map<string, Employee>();
  employees.forEach((employee) => employeeById.set(employee.id, employee));
  positions.forEach((position) => {
    position.occupants.forEach((occupant) => {
      if (!employeeById.has(occupant.employeeId)) {
        employeeById.set(occupant.employeeId, {
          id: occupant.employeeId,
          employeeCode: null,
          person: { firstName: occupant.name, lastName: "" },
        });
      }
    });
  });

  const employeePositionIds = new Map<string, string[]>();
  positions.forEach((position) => {
    position.occupants.forEach((occupant) => {
      const current = employeePositionIds.get(occupant.employeeId) ?? [];
      current.push(position.id);
      employeePositionIds.set(occupant.employeeId, current);
    });
  });
  const allEmployees = [...employeeById.values()].sort((a, b) =>
    `${a.person.firstName} ${a.person.lastName}`.localeCompare(
      `${b.person.firstName} ${b.person.lastName}`,
      "fa",
    ),
  );
  const employeeX = jobX + 340;
  const employeeY = new Map(
    allEmployees.map((employee, index) => [employee.id, index * 105]),
  );
  allEmployees.forEach((employee) => {
    const employeeName =
      `${employee.person.firstName} ${employee.person.lastName}`.trim() ||
      employee.employeeCode ||
      "کارمند";
    nodes.push({
      id: `employee-${employee.id}`,
      type: "orgCard",
      position: { x: employeeX, y: employeeY.get(employee.id) ?? 0 },
      data: {
        kind: "person",
        title: employeeName,
        subtitle: employee.employeeCode
          ? `کد پرسنلی: ${employee.employeeCode}`
          : undefined,
        badge: "کارمند شرکت",
        occupantEmployeeId: employee.id,
      },
    });
    const linkedPositionIds = employeePositionIds.get(employee.id) ?? [];
    if (linkedPositionIds.length > 0) {
      linkedPositionIds.forEach((positionId) => {
        edges.push({
          id: `position-employee-${positionId}-${employee.id}`,
          source: `position-${positionId}`,
          target: `employee-${employee.id}`,
          type: "smoothstep",
          style: { strokeDasharray: "3 4" },
        });
      });
    } else {
      edges.push({
        id: `${rootId}-employee-${employee.id}`,
        source: rootId,
        target: `employee-${employee.id}`,
        type: "smoothstep",
        style: { strokeDasharray: "3 4" },
      });
    }
  });

  return { nodes, edges };
}
