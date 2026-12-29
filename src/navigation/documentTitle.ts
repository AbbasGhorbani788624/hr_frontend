import { currentBreadcrumbLabel } from "./breadcrumbTrail";

export const DOCUMENT_TITLE_BRAND = "Ratorai HR";

const PATH_FALLBACK_TITLES: Record<string, string> = {
  "/": "داشبورد",
  "/evaluation/external": "فرم ارزیابی",
};

export function formatDocumentTitle(pageTitle: string): string {
  const trimmed = pageTitle.trim();
  if (!trimmed) {
    return DOCUMENT_TITLE_BRAND;
  }
  return `${DOCUMENT_TITLE_BRAND} | ${trimmed}`;
}

export function pageTitleFromLocation(
  pathname: string,
  searchParams: URLSearchParams,
): string {
  const fromBreadcrumb = currentBreadcrumbLabel(pathname, searchParams);
  if (fromBreadcrumb) {
    return fromBreadcrumb;
  }

  if (pathname.startsWith("/evaluation/external/")) {
    return PATH_FALLBACK_TITLES["/evaluation/external"];
  }

  const exact = PATH_FALLBACK_TITLES[pathname];
  if (exact) {
    return exact;
  }

  return "صفحه";
}