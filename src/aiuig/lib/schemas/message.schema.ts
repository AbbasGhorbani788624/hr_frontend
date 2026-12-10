import { z } from "zod";
import {
  contentBlockSchema,
  generativeUIResponseSchema,
} from "@/core/schema";

export const chatMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  content: generativeUIResponseSchema,
  createdAt: z.string().datetime(),
  status: z.enum(["pending", "streaming", "complete", "error"]).optional(),
  errorMessage: z.string().max(2000).optional(),
});

export const chatMessagesSchema = z.array(chatMessageSchema);

export const storedConversationSchema = z.object({
  id: z.string().min(1).max(128),
  title: z.string().min(1).max(200),
  updatedAt: z.string().datetime(),
  messages: chatMessagesSchema.max(200),
});

export const chatSessionStorageSchema = z.object({
  version: z.literal(1),
  activeConversationId: z.string().min(1).max(128).nullable(),
  conversations: z.array(storedConversationSchema).max(50),
});

export type FutureApiChatResponse = {
  messageId: string;
  blocks: z.infer<typeof contentBlockSchema>[];
};
