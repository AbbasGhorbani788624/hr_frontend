import type { OrgStructureVersionContent } from "./orgStructureVersionTypes";

const toDay = (value: string) => value.slice(0, 10);

const isPrimaryActivePositionOnDate = (
  row: NonNullable<OrgStructureVersionContent["employeePositionAssignments"]>[0],
  asOf: string,
) => {
  if (!row.isPrimary || row.status !== "ACTIVE") {
    return false;
  }
  if (toDay(row.startDate) > asOf) {
    return false;
  }
  if (row.endDate && toDay(row.endDate) <= asOf) {
    return false;
  }
  return true;
};

const isPrimaryActiveJobOnDate = (
  row: NonNullable<OrgStructureVersionContent["employeeJobAssignments"]>[0],
  asOf: string,
) => {
  if (!row.isPrimary || row.status !== "ACTIVE") {
    return false;
  }
  if (toDay(row.startDate) > asOf) {
    return false;
  }
  if (row.endDate && toDay(row.endDate) <= asOf) {
    return false;
  }
  return true;
};

const overlapWindow = (
  posStart: string,
  posEnd: string | null,
  jobStart: string,
  jobEnd: string | null,
) => {
  const from = posStart > jobStart ? posStart : jobStart;
  const ends = [posEnd, jobEnd].filter(Boolean) as string[];
  const to = ends.length === 0 ? null : ends.reduce((a, b) => (a > b ? a : b));
  if (to && from >= to) {
    return null;
  }
  return { validFrom: from, validTo: to };
};

export function derivePositionJobLinksFromVersionContent(
  content: OrgStructureVersionContent,
  asOfDate?: string,
) {
  const asOf = toDay(asOfDate ?? content.captureAsOfDate ?? new Date().toISOString());
  const positionById = new Map(content.positions.map((row) => [row.entityId, row]));
  const jobById = new Map(content.jobs.map((row) => [row.entityId, row]));

  type PosRow = NonNullable<OrgStructureVersionContent["employeePositionAssignments"]>[number];
  type JobRow = NonNullable<OrgStructureVersionContent["employeeJobAssignments"]>[number];
  const posByEmployee = new Map<string, PosRow>();
  for (const row of content.employeePositionAssignments ?? []) {
    if (!isPrimaryActivePositionOnDate(row, asOf)) {
      continue;
    }
    if (!posByEmployee.has(row.employeeId)) {
      posByEmployee.set(row.employeeId, row);
    }
  }

  const jobByEmployee = new Map<string, JobRow>();
  for (const row of content.employeeJobAssignments ?? []) {
    if (!isPrimaryActiveJobOnDate(row, asOf)) {
      continue;
    }
    if (!jobByEmployee.has(row.employeeId)) {
      jobByEmployee.set(row.employeeId, row);
    }
  }

  const segments = new Map<string, { from: string; to: string | null; employees: Set<string> }>();

  for (const [employeeId, posRow] of posByEmployee) {
    const jobRow = jobByEmployee.get(employeeId);
    if (!jobRow) {
      continue;
    }
    const window = overlapWindow(
      posRow.startDate,
      posRow.endDate,
      jobRow.startDate,
      jobRow.endDate,
    );
    if (!window) {
      continue;
    }
    const key = `${posRow.positionEntityId}\0${jobRow.jobEntityId}`;
    const bucket = segments.get(key) ?? {
      from: window.validFrom,
      to: window.validTo,
      employees: new Set<string>(),
    };
    bucket.employees.add(employeeId);
    if (window.validFrom < bucket.from) {
      bucket.from = window.validFrom;
    }
  }

  const links: OrgStructureVersionContent["positionJobLinks"] = [];
  for (const [key, bucket] of segments) {
    const [positionEntityId, jobEntityId] = key.split("\0");
    const pos = positionById.get(positionEntityId);
    const job = jobById.get(jobEntityId);
    links.push({
      positionEntityId,
      jobEntityId,
      positionTitle: pos?.title ?? "",
      jobTitle: job?.title ?? "",
      validFrom: bucket.from,
      validTo: bucket.to,
      employeeCountAtCapture: bucket.employees.size,
    });
  }

  return links.sort((a, b) =>
    a.positionEntityId === b.positionEntityId
      ? a.jobEntityId.localeCompare(b.jobEntityId)
      : a.positionEntityId.localeCompare(b.positionEntityId),
  );
}

export function effectiveVersionPositionJobLinks(content: OrgStructureVersionContent) {
  if ((content.employeePositionAssignments?.length ?? 0) > 0) {
    return derivePositionJobLinksFromVersionContent(content);
  }
  return content.positionJobLinks;
}