import {
  expectationsTabBreadcrumbLabel,
  scopeTitleForHub,
} from "../components/performance-competency/expectationsBreadcrumbLabels";
import type { OrgScope } from "../components/performance-competency/types";
import {
  labelForBreadcrumbSegment,
  labelForStructureStep,
} from "./breadcrumbLabels";

const MAX_CRUMBS = 4;

export type BreadcrumbCrumb = {
  to: string;
  label: string;
  isCurrent: boolean;
};

function isPathSegmentId(segment: string): boolean {
  return (
    segment.length > 20 ||
    /^[0-9a-f-]{8,}$/i.test(segment) ||
    /^\d+$/.test(segment)
  );
}

function withEvaluationParticipationCycleCrumbs(
  pathname: string,
  crumbs: BreadcrumbCrumb[],
): BreadcrumbCrumb[] {
  const match = /^\/evaluation\/participation\/cycles\/([^/]+)$/.exec(pathname);
  if (!match) {
    return crumbs;
  }

  return [
    {
      to: "/evaluation/participation",
      label: labelForBreadcrumbSegment("participation"),
      isCurrent: false,
    },
    {
      to: pathname,
      label: "جزئیات دوره مدیریت عملکرد",
      isCurrent: true,
    },
  ];
}

function withEvaluationParticipationAssignmentCrumbs(
  pathname: string,
  _crumbs: BreadcrumbCrumb[],
): BreadcrumbCrumb[] {
  const match =
    /^\/evaluation\/participation\/assignments\/([^/]+)(?:\/(.*))?$/.exec(
      pathname,
    );
  if (!match) {
    return _crumbs;
  }

  const assignmentId = match[1];
  const rest = match[2] ?? "";
  const assignmentTo = `/evaluation/assignments/${encodeURIComponent(assignmentId)}`;
  const developmentPlanTo = `/evaluation/participation/assignments/${encodeURIComponent(assignmentId)}/development-plan`;

  const result: BreadcrumbCrumb[] = [
    {
      to: "/evaluation/participation",
      label: labelForBreadcrumbSegment("participation"),
      isCurrent: false,
    },
    {
      to: assignmentTo,
      label: "جزئیات تخصیص",
      isCurrent: false,
    },
  ];

  if (rest === "development-plan") {
    result.push({
      to: pathname,
      label: labelForBreadcrumbSegment("development-plan"),
      isCurrent: true,
    });
  } else if (/^development-plan\/actions\//.test(rest)) {
    result.push({
      to: developmentPlanTo,
      label: labelForBreadcrumbSegment("development-plan"),
      isCurrent: false,
    });
    result.push({
      to: pathname,
      label: "جزئیات اقدام",
      isCurrent: true,
    });
  } else if (rest) {
    result.push({
      to: pathname,
      label: labelForBreadcrumbSegment(rest),
      isCurrent: true,
    });
  } else {
    result.push({ to: assignmentTo, label: "جزئیات تخصیص", isCurrent: true });
  }

  return result;
}

function withEvaluationAssignmentCrumbs(
  pathname: string,
  crumbs: BreadcrumbCrumb[],
): BreadcrumbCrumb[] {
  if (pathname.startsWith("/evaluation/participation/assignments/")) {
    return crumbs;
  }
  const match = /^\/evaluation\/assignments\/([^/]+)(?:\/(.*))?$/.exec(
    pathname,
  );
  if (!match) {
    return crumbs;
  }

  const assignmentId = match[1];
  const rest = match[2] ?? "";
  const assignmentTo = `/evaluation/assignments/${encodeURIComponent(assignmentId)}`;

  const result: BreadcrumbCrumb[] = [
    {
      to: "/evaluation/participation",
      label: labelForBreadcrumbSegment("evaluation"),
      isCurrent: false,
    },
    {
      to: assignmentTo,
      label: labelForBreadcrumbSegment("assignments"),
      isCurrent: false,
    },
  ];

  if (rest === "self-assessment/ai") {
    result.push({
      to: pathname,
      label: "خودارزیابی با AI",
      isCurrent: true,
    });
  } else if (rest === "self-assessment/evaluator-view") {
    result.push({
      to: pathname,
      label: "مشاهده خودارزیابی",
      isCurrent: true,
    });
  } else if (rest) {
    result.push({ to: pathname, label: "جزئیات", isCurrent: true });
  } else {
    result.push({
      to: assignmentTo,
      label: "جزئیات",
      isCurrent: true,
    });
  }

  return result;
}

function buildCrumbs(pathname: string): BreadcrumbCrumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return [];
  }

  const crumbs: BreadcrumbCrumb[] = [];
  let path = "";

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    path += `/${segment}`;
    const isLast = index === segments.length - 1;
    const looksLikeId = isLast && isPathSegmentId(segment);

    if (looksLikeId) {
      crumbs.push({
        to: path,
        label: "جزئیات",
        isCurrent: true,
      });
      break;
    }

    crumbs.push({
      to: path,
      label: labelForBreadcrumbSegment(segment),
      isCurrent: isLast,
    });
  }

  if (crumbs.length > MAX_CRUMBS) {
    const tail = crumbs.slice(-MAX_CRUMBS + 1);
    return [
      { to: crumbs[0].to, label: crumbs[0].label, isCurrent: false },
      { to: "", label: "…", isCurrent: false },
      ...tail,
    ];
  }

  return crumbs;
}

function withPeopleDetailCrumbs(
  pathname: string,
  crumbs: BreadcrumbCrumb[],
): BreadcrumbCrumb[] {
  const match = /^\/people\/([^/]+)$/.exec(pathname);
  if (!match || match[1] === "new") {
    return crumbs;
  }

  const base: BreadcrumbCrumb[] =
    crumbs.length > 0
      ? crumbs.map((crumb, index) =>
          index === crumbs.length - 1
            ? { ...crumb, isCurrent: false }
            : crumb,
        )
      : [
          {
            to: "/people",
            label: labelForBreadcrumbSegment("people"),
            isCurrent: false,
          },
        ];

  base.push({
    to: pathname,
    label: "پروفایل کارمند",
    isCurrent: true,
  });

  return base;
}

function withStructureStepCrumbs(
  pathname: string,
  crumbs: BreadcrumbCrumb[],
  searchParams: URLSearchParams,
): BreadcrumbCrumb[] {
  if (pathname !== "/structure") {
    return crumbs;
  }

  const step = searchParams.get("step");
  const base: BreadcrumbCrumb[] =
    crumbs.length > 0
      ? crumbs.map((crumb, index) =>
          index === crumbs.length - 1
            ? { ...crumb, isCurrent: false }
            : crumb,
        )
      : [
          {
            to: "/structure",
            label: labelForBreadcrumbSegment("structure"),
            isCurrent: false,
          },
        ];

  const stepQuery = step ? `?step=${encodeURIComponent(step)}` : "";
  base.push({
    to: `/structure${stepQuery}`,
    label: labelForStructureStep(step),
    isCurrent: true,
  });

  return base;
}

function withOrgStructureVersionsCrumbs(
  pathname: string,
  search: string,
  crumbs: BreadcrumbCrumb[],
): BreadcrumbCrumb[] {
  if (pathname !== "/org-structure/versions") {
    return crumbs;
  }

  const suffix = search ? `?${search}` : "";
  return [
    {
      to: "/structure",
      label: labelForBreadcrumbSegment("structure"),
      isCurrent: false,
    },
    {
      to: `/org-structure/versions${suffix}`,
      label: labelForBreadcrumbSegment("org-structure"),
      isCurrent: true,
    },
  ];
}

function withExpectationsScopeCrumbs(
  pathname: string,
  crumbs: BreadcrumbCrumb[],
  searchParams: URLSearchParams,
): BreadcrumbCrumb[] {
  if (pathname !== "/expectations") {
    return crumbs;
  }

  const scopeParam = searchParams.get("scope");
  const scope =
    scopeParam === "COMPANY" ||
    scopeParam === "DEPARTMENT" ||
    scopeParam === "POSITION" ||
    scopeParam === "JOB" ||
    scopeParam === "EMPLOYEE"
      ? (scopeParam as OrgScope)
      : null;
  const tabParam = searchParams.get("tab");
  const tabLabel = expectationsTabBreadcrumbLabel(
    tabParam === "competency" ? "competency" : "goals",
  );

  const base: BreadcrumbCrumb[] = [
    {
      to: "/expectations",
      label: labelForBreadcrumbSegment("expectations"),
      isCurrent: false,
    },
  ];

  if (scope) {
    const scopeQuery = new URLSearchParams(searchParams);
    base.push({
      to: `/expectations?${scopeQuery.toString()}`,
      label: scopeTitleForHub(scope),
      isCurrent: false,
    });
  }

  base.push({
    to: `/expectations?${searchParams.toString()}`,
    label: tabLabel,
    isCurrent: true,
  });

  return base;
}

/** Breadcrumb trail for the current URL (shared by UI and document title). */
export function buildBreadcrumbCrumbs(
  pathname: string,
  searchParams: URLSearchParams,
): BreadcrumbCrumb[] {
  let crumbs = buildCrumbs(pathname);
  crumbs = withOrgStructureVersionsCrumbs(
    pathname,
    searchParams.toString(),
    crumbs,
  );
  crumbs = withEvaluationParticipationCycleCrumbs(pathname, crumbs);
  crumbs = withEvaluationParticipationAssignmentCrumbs(pathname, crumbs);
  crumbs = withEvaluationAssignmentCrumbs(pathname, crumbs);
  crumbs = withPeopleDetailCrumbs(pathname, crumbs);
  crumbs = withStructureStepCrumbs(pathname, crumbs, searchParams);
  crumbs = withExpectationsScopeCrumbs(pathname, crumbs, searchParams);

  if (pathname === "/evaluation/templates") {
    const evalCrumb: BreadcrumbCrumb = {
      to: "/evaluation",
      label: labelForBreadcrumbSegment("evaluation"),
      isCurrent: false,
    };
    const tail: BreadcrumbCrumb = {
      to: pathname,
      label: labelForBreadcrumbSegment("templates"),
      isCurrent: true,
    };
    crumbs = [evalCrumb, tail];
  }

  if (pathname === "/evaluation/participation/development-plan-actions") {
    crumbs = [
      {
        to: "/evaluation/participation",
        label: labelForBreadcrumbSegment("participation"),
        isCurrent: false,
      },
      {
        to: pathname,
        label: labelForBreadcrumbSegment("development-plan-actions"),
        isCurrent: true,
      },
    ];
  }

  return crumbs;
}

export function currentBreadcrumbLabel(
  pathname: string,
  searchParams: URLSearchParams,
): string | null {
  const crumbs = buildBreadcrumbCrumbs(pathname, searchParams);
  for (let index = crumbs.length - 1; index >= 0; index -= 1) {
    const crumb = crumbs[index];
    if (crumb.isCurrent && crumb.label !== "…") {
      return crumb.label;
    }
  }
  const last = crumbs.at(-1);
  if (last && last.label !== "…") {
    return last.label;
  }
  return null;
}