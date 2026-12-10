import type { ReactNode } from "react";

type MainContentProps = {
  children: ReactNode;
};

export function MainContent({ children }: MainContentProps) {
  return (
    <main className="fixed bottom-0 left-4 right-20 top-[5.5rem] overflow-x-hidden overflow-y-auto ">
      {children}
    </main>
  );
}
