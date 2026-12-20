import { RefreshCw } from "lucide-react";
import { EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_DISPLAY } from "../../evaluation/evaluationAiProviderError";
import { Button } from "../ui/Button";

type Props = {
  isChatBusy?: boolean;
  onRetry?: () => void;
  contextLine?: string | null;
};

export function EvaluationAiChatProviderError({
  isChatBusy = false,
  onRetry,
  contextLine = null,
}: Props) {
  return (
    <div
      className="rounded-2xl border border-danger/30 bg-danger/5 p-4"
      role="alert"
      aria-live="assertive"
    >
      {contextLine ? (
        <p className="text-xs font-medium text-text-secondary">{contextLine}</p>
      ) : null}
      <p
        className={`text-sm font-semibold text-danger ${
          contextLine ? "mt-2" : ""
        }`}
      >
        {EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_DISPLAY}
      </p>
      {onRetry ? (
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            className="h-9 gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text-primary"
            onClick={onRetry}
            disabled={isChatBusy}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            تلاش دوباره
          </Button>
        </div>
      ) : null}
    </div>
  );
}