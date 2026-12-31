import type { ReactNode } from "react";
import { Button } from "../ui/Button";

export function StructureEmptyState({
  title,
  description,
  primaryAction,
  secondaryAction,
}: {
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-10 text-center">
      <h3 className="text-base font-bold text-text-primary">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">{description}</p>
      {primaryAction ? (
        <Button
          type="button"
          variant="primary"
          className="mt-5"
          onClick={primaryAction.onClick}
        >
          {primaryAction.label}
        </Button>
      ) : null}
      {secondaryAction ? <div className="mt-3">{secondaryAction}</div> : null}
    </div>
  );
}