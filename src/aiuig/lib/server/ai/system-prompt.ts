import { composeSystemPrompt, getPromptCapabilities } from "@/core/prompt";
import { defaultRegistry } from "@/core/registry/create-registry";
import {
  SUBMIT_BLOCKS_TOOL_NAME,
  submitBlocksToolDefinition,
  submitBlocksToolSpec,
} from "./submit-blocks-tool";

export const AI_STUDIO_BASE_INSTRUCTIONS =
  "You are AI Studio, an assistant that responds with structured UI content for a Generative UI renderer.";

/** Backward-compatible default prompt constant. */
export const AI_STUDIO_SYSTEM_PROMPT = composeSystemPrompt(
  { baseInstructions: AI_STUDIO_BASE_INSTRUCTIONS },
  getPromptCapabilities(defaultRegistry)
);

export { composeSystemPrompt } from "@/core/prompt";
export type {
  PromptCapabilities,
  PromptCapability,
  PromptConfig,
} from "@/core/prompt";
export {
  SUBMIT_BLOCKS_TOOL_NAME,
  submitBlocksToolDefinition,
  submitBlocksToolSpec,
};
