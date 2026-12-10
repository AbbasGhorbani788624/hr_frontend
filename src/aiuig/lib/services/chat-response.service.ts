import { isMockChatMode } from "@/lib/config/chat-mode";
import { createChatIdempotencyKey } from "@/lib/chat-retry";
import {
  adaptAIResponseBlocks,
  adaptMockBlocks,
  type AdaptedChatResponse,
} from "@/lib/adapters/chat-response.adapter";
import {
  createChatConversation,
  fetchChatApiStreamResponse,
  type AIStreamEvent,
} from "@/lib/services/ai-api.service";
import { fetchMockAiResponse } from "@/lib/services/mock-ai.service";
import { finalizeChatApiRequestMessages } from "@/lib/utils/chat-history";
import {
  aiResponseBlockSchema,
  type AIResponseBlock,
  type ChatApiRequest,
} from "@/lib/schemas/chat-api.schema";

export async function fetchAssistantResponse(
  args: {
    latestUserMessage: string;
    history: ChatApiRequest["messages"];
    conversationId?: string;
  },
  options?: {
    signal?: AbortSignal;
    idempotencyKey?: string;
    preparedRequest?: ChatApiRequest;
    onRequestPrepared?: (request: ChatApiRequest) => void;
    onProgress?: (response: AdaptedChatResponse) => void;
    onConversationId?: (conversationId: string) => void;
  }
): Promise<AdaptedChatResponse> {
  if (isMockChatMode()) {
    const request: ChatApiRequest = options?.preparedRequest ?? {
      messages: finalizeChatApiRequestMessages(
        args.history,
        args.latestUserMessage
      ),
      ...(args.conversationId ? { conversationId: args.conversationId } : {}),
    };
    options?.onRequestPrepared?.(request);
    const mock = await fetchMockAiResponse(
      args.latestUserMessage,
      options?.signal
    );
    const adapted = adaptMockBlocks(`mock_${Date.now()}`, mock.blocks);
    if (!adapted.success) throw new Error(adapted.error);
    return adapted.data;
  }

  const completedBlocks = new Map<string, AIResponseBlock>();
  const textDeltas = new Map<string, string>();
  const blockOrder: string[] = [];
  let messageId = "streaming-message";

  function publishProgress() {
    const blocks: unknown[] = [];
    for (const id of blockOrder) {
      const completed = completedBlocks.get(id);
      if (completed) {
        blocks.push(...adaptAIResponseBlocks(completed));
        continue;
      }
      const text = textDeltas.get(id);
      if (text) blocks.push({ type: "text", content: text });
    }

    if (blocks.length === 0) {
      options?.onProgress?.({
        messageId,
        status: "streaming",
        response: { version: 1, blocks: [] },
      });
      return;
    }
    const adapted = adaptMockBlocks(messageId, blocks);
    if (adapted.success) {
      options?.onProgress?.({
        ...adapted.data,
        status: "streaming",
      });
    }
  }

  let request = options?.preparedRequest;
  if (!request) {
    const conversationId =
      args.conversationId ??
      (await createChatConversation({ signal: options?.signal }));
    request = {
      messages: finalizeChatApiRequestMessages(
        args.history,
        args.latestUserMessage
      ),
      conversationId,
    };
  }
  if (options?.signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
  if (request.conversationId) {
    options?.onConversationId?.(request.conversationId);
  }
  options?.onRequestPrepared?.(request);

  return fetchChatApiStreamResponse(
    request,
    {
      signal: options?.signal,
      idempotencyKey:
        options?.idempotencyKey ?? createChatIdempotencyKey(),
      onEvent(event: AIStreamEvent) {
        messageId = event.messageId;
        if (event.event === "block.started") {
          const blockId = event.payload.blockId;
          if (typeof blockId === "string" && !blockOrder.includes(blockId)) {
            blockOrder.push(blockId);
          }
          return;
        }
        if (event.event === "block.delta") {
          const blockId = event.payload.blockId;
          const delta = event.payload.delta;
          if (
            typeof blockId !== "string" ||
            typeof delta !== "object" ||
            delta === null ||
            !("text" in delta) ||
            typeof delta.text !== "string"
          ) {
            return;
          }
          textDeltas.set(blockId, (textDeltas.get(blockId) ?? "") + delta.text);
          publishProgress();
          return;
        }
        if (
          event.event === "block.completed" ||
          event.event === "block.invalid"
        ) {
          const parsed = aiResponseBlockSchema.safeParse(event.payload.block);
          if (!parsed.success) return;
          if (!blockOrder.includes(parsed.data.id)) {
            blockOrder.push(parsed.data.id);
          }
          completedBlocks.set(parsed.data.id, parsed.data);
          publishProgress();
        }
      },
    }
  );
}
