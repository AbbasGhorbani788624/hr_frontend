import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useSearchParams } from "react-router";
import {
  formatDocumentTitle,
  pageTitleFromLocation,
} from "./documentTitle";

type DocumentTitleContextValue = {
  setPageTitleOverride: (title: string | null) => void;
};

const DocumentTitleContext = createContext<DocumentTitleContextValue | null>(
  null,
);

export function DocumentTitleProvider({ children }: { children: ReactNode }) {
  const [override, setPageTitleOverride] = useState<string | null>(null);
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  const value = useMemo(() => ({ setPageTitleOverride }), []);

  useEffect(() => {
    const pageTitle =
      override ?? pageTitleFromLocation(pathname, searchParams);
    document.title = formatDocumentTitle(pageTitle);
  }, [override, pathname, searchParams]);

  return (
    <DocumentTitleContext.Provider value={value}>
      {children}
    </DocumentTitleContext.Provider>
  );
}

/**
 * Override the tab title for dynamic pages (employee name, action title, …).
 * Clears on unmount or when `title` is null/undefined.
 */
export function useDocumentTitle(title: string | null | undefined) {
  const context = useContext(DocumentTitleContext);
  if (!context) {
    throw new Error("useDocumentTitle must be used within DocumentTitleProvider");
  }

  const { setPageTitleOverride } = context;

  useEffect(() => {
    if (title == null || title.trim() === "") {
      setPageTitleOverride(null);
      return;
    }
    setPageTitleOverride(title.trim());
    return () => setPageTitleOverride(null);
  }, [title, setPageTitleOverride]);
}