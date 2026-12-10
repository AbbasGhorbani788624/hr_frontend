export const SUBMIT_BLOCKS_TOOL_NAME = "submit_content_blocks";

/** Vendor-neutral tool schema; provider adapters map it to their tool format. */
export const submitBlocksToolSpec = {
  name: SUBMIT_BLOCKS_TOOL_NAME,
  description:
    "Submit the final UI response as validated content blocks for the AI Studio renderer.",
  parameters: {
    type: "object" as const,
    properties: {
      blocks: {
        type: "array",
        description: "Ordered list of content blocks",
        items: {
          type: "object",
          properties: {
            type: { type: "string" },
          },
          required: ["type"],
          additionalProperties: true,
        },
      },
    },
    required: ["blocks"],
  },
};

/** @deprecated Anthropic-shaped alias; prefer submitBlocksToolSpec in new adapters. */
export const submitBlocksToolDefinition = {
  name: submitBlocksToolSpec.name,
  description: submitBlocksToolSpec.description,
  input_schema: submitBlocksToolSpec.parameters,
};
