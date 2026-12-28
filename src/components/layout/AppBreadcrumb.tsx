import { Link, useLocation, useSearchParams } from "react-router";
import {
  expectationsTabBreadcrumbLabel,
  scopeTitleForHub,
} from "../performance-competency/expectationsBreadcrumbLabels";
import {
  labelForBreadcrumbSegment,
  labelForStructureStep,
} from "../../navigation/breadcrumbLabels";
import type { OrgScope } from "../performance-competency/types";

const MAX_CRUMBS = 4;

type Crumb = { to: string; label: string; isCurrent: boolean };

function isPathSegmentId(segment: string): boolean {
  return (
    segment.length > 20 ||
    /^[0-9a-f-]{8,}$/i.test(segment) ||
    /^\d+$/.test(segment)
  );
}

function withEvaluationParticipationCycleCrumbs(
  pathname: string,
  crumbs: Crumb[],
): Crumb[] {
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
  _crumbs: Crumb[],
): Crumb[] {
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

  const result: Crumb[] = [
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
  } else if (rest) {
    result.push({ to: pathname, label: labelForBreadcrumbSegment(rest), isCurrent: true });
  } else {
    result.push({ to: assignmentTo, label: "جزئیات تخصیص", isCurrent: true });
  }

  return result;
}

function withEvaluationAssignmentCrumbs(
  pathname: string,
  crumbs: Crumb[],
): Crumb[] {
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

  const result: Crumb[] = [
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

function buildCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return [];
  }

  const crumbs: Crumb[] = [];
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

function withPeopleDetailCrumbs(pathname: string, crumbs: Crumb[]): Crumb[] {
  const match = /^\/people\/([^/]+)$/.exec(pathname);
  if (!match || match[1] === "new") {
    return crumbs;
  }

  const base: Crumb[] =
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
  crumbs: Crumb[],
  searchParams: URLSearchParams,
): Crumb[] {
  if (pathname !== "/structure") {
    return crumbs;
  }

  const step = searchParams.get("step");
  const base: Crumb[] =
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

function withExpectationsScopeCrumbs(
  pathname: string,
  crumbs: Crumb[],
  searchParams: URLSearchParams,
): Crumb[] {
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

  const base: Crumb[] = [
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

export function AppBreadcrumb() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  let crumbs = buildCrumbs(pathname);
  crumbs = withEvaluationParticipationCycleCrumbs(pathname, crumbs);
  crumbs = withEvaluationParticipationAssignmentCrumbs(pathname, crumbs);
  crumbs = withEvaluationAssignmentCrumbs(pathname, crumbs);
  crumbs = withPeopleDetailCrumbs(pathname, crumbs);
  crumbs = withStructureStepCrumbs(pathname, crumbs, searchParams);
  crumbs = withExpectationsScopeCrumbs(pathname, crumbs, searchParams);

  if (pathname === "/evaluation/templates") {
    const evalCrumb: Crumb = {
      to: "/evaluation",
      label: labelForBreadcrumbSegment("evaluation"),
      isCurrent: false,
    };
    const tail: Crumb = {
      to: pathname,
      label: labelForBreadcrumbSegment("templates"),
      isCurrent: true,
    };
    crumbs = [evalCrumb, tail];
  }

  if (
    crumbs.length <= 1 &&
    pathname !== "/structure" &&
    pathname !== "/evaluation" &&
    pathname !== "/expectations" &&
    !/^\/people\/[^/]+$/.test(pathname)
  ) {
    return null;
  }

  return (
    <nav aria-label="مسیر صفحه" className="text-sm text-text-secondary">
      <ol className="flex flex-wrap items-center gap-1">
        {crumbs.map((crumb, index) => (
          <li key={`${crumb.to}-${index}`} className="flex items-center gap-1">
            {index > 0 ? (
              <span aria-hidden="true" className="text-text-secondary/70">
                ›
              </span>
            ) : null}
            {crumb.isCurrent || crumb.to === "" ? (
              <span
                className="font-medium text-text-primary"
                aria-current={crumb.isCurrent ? "page" : undefined}
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.to}
                className="font-medium text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}