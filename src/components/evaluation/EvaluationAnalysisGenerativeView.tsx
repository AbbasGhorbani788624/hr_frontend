import { useMemo, type ReactNode } from "react";
import { AIResponseRenderer } from "@/core/renderer/AIResponseRenderer";
import type { GenerativeUIResponse } from "@/core/schema";
import { evaluationGenerativeUiTheme } from "../../evaluation/evaluationGenerativeUiTheme";
import "@/ai-studio.css";

type Props = {
  response: GenerativeUIResponse | null;
  /** Plain prose when generative blocks cannot be built */
  fallback?: ReactNode;
  className?: string;
};

export function EvaluationAnalysisGenerativeView({
  response,
  fallback = null,
  className = "",
}: Props) {
  const safeResponse = useMemo(() => {
    if (!response?.blocks?.length) {
      return null;
    }
    return response;
  }, [response]);

  if (!safeResponse) {
    return fallback ? <>{fallback}</> : null;
  }

  return (
    <div
      dir="auto"
      className={`ai-studio min-w-0 ${className}`.trim()}
    >
      <AIResponseRenderer
        response={safeResponse}
        mode="inherit"
        theme={evaluationGenerativeUiTheme}
        formContext={{
          readOnly: true,
        }}
      />
    </div>
  );
}