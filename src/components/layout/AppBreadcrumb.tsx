import { Link, useLocation, useSearchParams } from "react-router";
import { buildBreadcrumbCrumbs } from "../../navigation/breadcrumbTrail";

export function AppBreadcrumb() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const crumbs = buildBreadcrumbCrumbs(pathname, searchParams);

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