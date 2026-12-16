import { PenLine, Sparkles } from "lucide-react";
import {
  goalCreationMode,
  goalModeHint,
  goalModeLabel,
  type GoalCreationMode,
} from "./expectationsPageCopy";
import type { OrgScope } from "./types";
import { scopeLabel } from "./labels";

type GoalModeBannerProps = {
  scope: OrgScope;
  ownerTitle: string;
};

export function GoalModeBanner({ scope, ownerTitle }: GoalModeBannerProps) {
  const mode = goalCreationMode(scope);
  if (!mode) return null;

  return (
    <div
      className={`flex flex-wrap items-start gap-3 rounded-xl border px-4 py-3 ${
        mode === "ai"
          ? "border-primary/30 bg-primary/5"
          : "border-border bg-background/50"
      }`}
    >
      <ModeIcon mode={mode} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-primary">
          {scopeLabel[scope]}
          {ownerTitle ? (
            <>
              {" "}
              · <span className="font-bold">{ownerTitle}</span>
            </>
          ) : null}
        </p>
        <p className="mt-0.5 text-xs font-medium text-primary">
          {goalModeLabel(mode)}
        </p>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          {goalModeHint(scope)}
        </p>
      </div>
    </div>
  );
}

function ModeIcon({ mode }: { mode: GoalCreationMode }) {
  const Icon = mode === "ai" ? Sparkles : PenLine;
  return (
    <span
      className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
        mode === "ai" ? "bg-primary/15 text-primary" : "bg-surface text-text-secondary"
      }`}
      aria-hidden="true"
    >
      <Icon className="size-4" />
    </span>
  );
}