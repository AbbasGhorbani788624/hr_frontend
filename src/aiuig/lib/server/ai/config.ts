import "server-only";

export type AIProviderConfig = {
  anthropicApiKey: string | undefined;
  anthropicBaseURL: string;
  anthropicModel: string;
};

const DEFAULT_BASE_URL = "https://api.gapgpt.ir/v1";
const DEFAULT_MODEL = "qwen3.8-flash";

export function getAIProviderConfig(
  env: Record<string, string | undefined> = process.env,
): AIProviderConfig {
  const configuredBase = env.ANTHROPIC_BASE_URL?.trim();
  return {
    anthropicApiKey: env.ANTHROPIC_API_KEY?.trim() || undefined,
    anthropicBaseURL: configuredBase
      ? configuredBase.replace(/\/+$/, "")
      : DEFAULT_BASE_URL,
    anthropicModel: env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL,
  };
}