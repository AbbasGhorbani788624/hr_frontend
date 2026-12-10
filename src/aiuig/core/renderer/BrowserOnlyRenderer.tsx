"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";

type Props<P extends object> = {
  load: () => Promise<ComponentType<P>>;
  componentProps: P;
  loading: ReactNode;
  renderError: (error: Error) => ReactNode;
};

export function BrowserOnlyRenderer<P extends object>({
  load,
  componentProps,
  loading,
  renderError,
}: Props<P>) {
  const [Component, setComponent] = useState<ComponentType<P> | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;
    void load().then(
      (loadedComponent) => {
        if (active) setComponent(() => loadedComponent);
      },
      (error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error : new Error("Renderer failed to load.")
          );
        }
      }
    );
    return () => {
      active = false;
    };
  }, [load]);

  if (loadError) return renderError(loadError);
  if (!Component) return loading;
  return <Component {...componentProps} />;
}
