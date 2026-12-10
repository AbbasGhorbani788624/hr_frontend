import "server-only";

import { createOpenRouterAdapter } from "@/lib/server/ai/adapters/openrouter";
import {
  getAIProviderConfig,
  type AIProviderConfig,
} from "@/lib/server/ai/config";
import type { AIProvider } from "@/lib/server/ai/types";

export function createAIProvider(
  config: AIProviderConfig = getAIProviderConfig(),
): AIProvider {
  return createOpenRouterAdapter({ config });
}