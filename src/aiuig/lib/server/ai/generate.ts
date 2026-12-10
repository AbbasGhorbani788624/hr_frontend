import "server-only";

import type { ChatApiRequest } from "@/lib/schemas/chat-api.schema";
import { defaultRegistry } from "@/core/registry/create-registry";
import type { GuiComponentRegistry } from "@/core/registry/types";
import {
  composeSystemPrompt,
  getPromptCapabilities,
  type PromptConfig,
} from "@/core/prompt";
import { ProviderError } from "@/lib/server/ai/errors";
import { parseModelBlocksPayload } from "@/lib/server/ai/parse-model-blocks";
import { createAIProvider } from "@/lib/server/ai/registry";
import type { AIProvider, GenerateResult } from "@/lib/server/ai/types";
import { AI_STUDIO_BASE_INSTRUCTIONS } from "@/lib/server/ai/system-prompt";

export type GenerateContentBlocksOptions = {
  signal?: AbortSignal;
  provider?: AIProvider;
  promptConfig?: PromptConfig;
  componentRegistry?: GuiComponentRegistry;
};

/**
 * Host orchestrator: provider I/O, then canonical Zod validation.
 * Adapters must not skip this layer.
 */
export async function generateContentBlocks(
  request: Pick<ChatApiRequest, "messages">,
  options?: GenerateContentBlocksOptions
): Promise<GenerateResult> {
  const provider = options?.provider ?? createAIProvider();
  const componentRegistry = options?.componentRegistry ?? defaultRegistry;
  const raw = await provider.generate({
    messages: request.messages,
    systemPrompt: composeSystemPrompt(
      {
        ...options?.promptConfig,
        baseInstructions:
          options?.promptConfig?.baseInstructions ?? AI_STUDIO_BASE_INSTRUCTIONS,
      },
      getPromptCapabilities(componentRegistry)
    ),
    signal: options?.signal,
  });

  const parsed = parseModelBlocksPayload(raw.payload);
  if (!parsed.ok) {
    throw new ProviderError(parsed.reason, "INVALID_CONTENT_BLOCKS");
  }

  return {
    blocks: parsed.blocks,
    usage: raw.usage,
    metadata: raw.metadata,
  };
}
