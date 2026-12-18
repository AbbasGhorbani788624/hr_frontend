import type { ReactNode } from "react";
import { AppBreadcrumb } from "../layout/AppBreadcrumb";

type MainContentProps = {
  children: ReactNode;
};

export function MainContent({ children }: MainContentProps) {
  return (
    <main className="fixed bottom-0 left-4 right-20 top-[5.5rem] overflow-x-hidden overflow-y-auto ">
      <div className="px-4 pt-3 mb-5 ">
        <AppBreadcrumb />
      </div>
      {children}
    </main>
  );
}
