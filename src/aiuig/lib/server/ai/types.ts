import "server-only";

import type { ContentBlock } from "@/core/schema";

export type ProviderChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type GenerateOptions = {
  model?: string;
  maxOutputTokens?: number;
};

export type GenerateInput = {
  messages: ProviderChatMessage[];
  systemPrompt: string;
  signal?: AbortSignal;
  options?: GenerateOptions;
};

export type TokenUsage = {
  inputTokens?: number;
  outputTokens?: number;
};

/**
 * Untrusted adapter output. Canonical Zod validation happens in the
 * orchestrator, not inside vendor adapters.
 */
export type ProviderRawResult = {
  payload: unknown;
  usage?: TokenUsage;
  metadata?: Record<string, unknown>;
};

export type GenerateResult = {
  blocks: ContentBlock[];
  usage?: TokenUsage;
  metadata?: Record<string, unknown>;
};

export interface AIProvider {
  readonly id: "chat";
  generate(input: GenerateInput): Promise<ProviderRawResult>;
}