import { Suspense, type ReactNode } from "react";
import { DashboardLayout } from "./DashboardLayout";
import { PageContentLoading } from "./PageContentLoading";

type DashboardPageShellProps = {
  children: ReactNode;
  loadingMessage?: string;
};

/**
 * Keeps header + sidebar mounted while lazy route chunks load.
 */
export function DashboardPageShell({
  children,
  loadingMessage,
}: DashboardPageShellProps) {
  return (
    <DashboardLayout>
      <Suspense
        fallback={
          <PageContentLoading
            message={loadingMessage ?? "در حال بارگذاری صفحه…"}
          />
        }
      >
        {children}
      </Suspense>
    </DashboardLayout>
  );
}