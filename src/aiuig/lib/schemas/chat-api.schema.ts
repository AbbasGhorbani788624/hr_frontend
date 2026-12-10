import { z } from "zod";
import {
  contentBlocksSchema,
  jsonObjectKeySchema,
  jsonValueSchema,
} from "@/core/schema";

export const AI_RESPONSE_SCHEMA_VERSION = "1.1" as const;
export const SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS = ["1.0", "1.1"] as const;
export const AI_MESSAGE_STATUSES = [
  "pending",
  "streaming",
  "complete",
  "error",
  "cancelled",
] as const;
export const AI_BLOCK_STATUSES = [
  "pending",
  "streaming",
  "complete",
  "error",
  "cancelled",
] as const;

const MAX_MESSAGES = 20;
const MAX_MESSAGE_TEXT = 8_000;
const MAX_CONVERSATION_ID = 128;
const MAX_OBJECT_PROPERTIES = 500;

const jsonObjectSchema = z
  .record(jsonObjectKeySchema, jsonValueSchema)
  .refine((value) => Object.keys(value).length <= MAX_OBJECT_PROPERTIES, {
    message: "JSON object has too many properties",
  });
const metadataSchema = jsonObjectSchema.superRefine((metadata, ctx) => {
  if (typeof metadata.createdAt !== "string" || metadata.createdAt.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["createdAt"],
      message: "Response metadata requires a createdAt string",
    });
  }
});

export const chatApiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(MAX_MESSAGE_TEXT),
}).strict();

export const chatApiRequestSchema = z.object({
  messages: z.array(chatApiMessageSchema).min(1).max(MAX_MESSAGES),
  conversationId: z.string().min(1).max(MAX_CONVERSATION_ID).optional(),
}).strict();

export type ChatApiRequest = z.infer<typeof chatApiRequestSchema>;

export const chatApiSuccessResponseSchema = z.object({
  messageId: z.string().min(1),
  blocks: contentBlocksSchema,
}).strict();

export const chatApiResponseEnvelopeSchema = z.object({
  messageId: z.string().min(1),
  blocks: z.array(z.unknown()).max(100),
}).strict();

export const responseErrorSchema = z
  .object({
    code: z.string().min(1).max(100),
    message: z.string().min(1).max(500),
    retryable: z.boolean(),
    details: jsonObjectSchema.optional(),
  })
  .strict();

type BlockIdentity = {
  id: string;
  type: string;
  status: string;
  content: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBlockIdentity(value: unknown): value is BlockIdentity {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.type === "string" &&
    typeof value.status === "string" &&
    "content" in value
  );
}

export const aiResponseBlockSchema = z
  .object({
    id: z.string().min(1).max(128),
    type: z.string().min(1).max(64),
    status: z.enum(AI_BLOCK_STATUSES),
    content: jsonValueSchema,
    metadata: jsonObjectSchema,
    error: responseErrorSchema.optional(),
  })
  .strict()
  .superRefine((block, ctx) => {
    if (block.status === "error" && !block.error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["error"],
        message: "Error blocks require an error object",
      });
    }
  });

export const aiResponseMessageSchema = z
  .object({
    schemaVersion: z.enum(SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS),
    messageId: z.string().min(1).max(128),
    requestId: z.string().min(1).max(128),
    status: z.enum(AI_MESSAGE_STATUSES),
    blocks: z.array(aiResponseBlockSchema).max(100),
    metadata: metadataSchema,
    error: responseErrorSchema.optional(),
  })
  .strict()
  .superRefine((message, ctx) => {
    if (message.status === "error" && !message.error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["error"],
        message: "Error messages require an error object",
      });
    }

    const blockIds = new Set<string>();
    const containerTypes = new Set(["card", "grid", "layout"]);
    const validateBlockIds = (
      block: { id: string; type: string; status: string; content: unknown },
      path: Array<string | number>
    ) => {
      if (blockIds.has(block.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...path, "id"],
          message: "Block identifiers must be unique within a message",
        });
      }
      blockIds.add(block.id);

      if (
        block.status !== "complete" ||
        !containerTypes.has(block.type) ||
        !isRecord(block.content) ||
        !Array.isArray(block.content.children)
      ) {
        return;
      }

      block.content.children.forEach((child, index) => {
        if (isBlockIdentity(child)) {
          validateBlockIds(
            child,
            [...path, "content", "children", index]
          );
        }
      });
    };

    message.blocks.forEach((block, index) => {
      validateBlockIds(block, ["blocks", index]);
    });
  });

export const apiErrorEnvelopeSchema = z.object({
  schemaVersion: z.enum(SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS),
  requestId: z.string().min(1).max(128),
  status: z.literal("error"),
  error: responseErrorSchema,
}).strict();

export const chatApiResponseSchema = z.union([
  aiResponseMessageSchema,
  chatApiResponseEnvelopeSchema,
]);

export type AIResponseMessage = z.infer<typeof aiResponseMessageSchema>;
export type AIResponseBlock = z.infer<typeof aiResponseBlockSchema>;

export type ChatApiSuccessResponse = z.infer<typeof chatApiSuccessResponseSchema>;

export const chatApiErrorResponseSchema = z.union([
  z.object({ error: z.string().min(1).max(500) }).strict(),
  apiErrorEnvelopeSchema,
]);

export type ChatApiErrorResponse = z.infer<typeof chatApiErrorResponseSchema>;
