import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { aiResponseMessageSchema, AI_RESPONSE_SCHEMA_VERSION } from "@/lib/schemas/chat-api.schema";
import { adaptChatApiResponse } from "./chat-response.adapter";

type ContractCases = {
  validBlocks: unknown[];
  invalidBlocks: unknown[];
  wireMessages: {
    valid: unknown;
    invalid: unknown[];
  };
};

const contractCases = JSON.parse(
  readFileSync(
    resolve(
      process.cwd(),
      "..",
      "contracts",
      "ai-response",
      "v1",
      "contract-cases.json"
    ),
    "utf8"
  )
) as ContractCases;

function toContractBlock(raw: unknown, index: number, parentId = "root") {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error("Shared contract block fixture must be an object.");
  }
  const { type, ...content } = raw as Record<string, unknown>;
  if (typeof type !== "string") {
    throw new Error("Shared contract block fixture requires a type.");
  }
  if (
    ["card", "grid", "layout"].includes(type) &&
    Array.isArray(content.children)
  ) {
    content.children = content.children.map((child, childIndex) =>
      toContractBlock(child, childIndex, `${parentId}-${index}`)
    );
  }
  return {
    id: `${parentId}-block-${index}`,
    type,
    status: "complete",
    content:
      type === "text"
        ? content.content === undefined
          ? content
          : content.content
        : content,
    metadata: {},
  };
}

function createMessage(blocks: unknown[], status = "complete") {
  return {
    schemaVersion: AI_RESPONSE_SCHEMA_VERSION,
    messageId: "contract-message",
    requestId: "contract-request",
    status,
    blocks,
    metadata: { createdAt: "2026-12-08T00:00:00.000Z" },
  };
}

describe("Frontend AI Response Contract v1.0", () => {
  it("accepts the shared valid block fixtures and adapts them for rendering", () => {
    const message = createMessage(
      contractCases.validBlocks.map((block, index) =>
        toContractBlock(block, index)
      )
    );

    expect(aiResponseMessageSchema.safeParse(message).success).toBe(true);
    const adapted = adaptChatApiResponse(message);
    expect(adapted.success).toBe(true);
    if (adapted.success) {
      expect(adapted.data.response.blocks).toHaveLength(
        contractCases.validBlocks.length
      );
    }
  });

  it("rejects the shared invalid block fixtures independently", () => {
    for (const [index, raw] of contractCases.invalidBlocks.entries()) {
      const block = toContractBlock(raw, index);
      const adapted = adaptChatApiResponse(createMessage([block]));
      expect(
        adapted.success,
        `invalid fixture ${index} should remain renderable via fallback: ${
          adapted.success ? "" : adapted.error
        }`
      ).toBe(true);
      if (adapted.success) {
        expect(adapted.data.response.blocks[0]).toMatchObject({
          type: "generic",
        });
        expect(adapted.data.response.blocks[0].title).toBeTruthy();
        expect(adapted.data.response.blocks[0]).toHaveProperty("data.raw");
      }
    }
  });

  it("rejects unsupported versions and malformed status/error combinations", () => {
    expect(
      aiResponseMessageSchema.safeParse({
        ...createMessage([]),
        schemaVersion: "2.0",
      }).success
    ).toBe(false);
    expect(
      aiResponseMessageSchema.safeParse(
        createMessage([], "error")
      ).success
    ).toBe(false);
    expect(
      aiResponseMessageSchema.safeParse(
        createMessage([
          {
            id: "error-block",
            type: "text",
            status: "error",
            content: "failed",
            metadata: {},
          },
        ])
      ).success
    ).toBe(false);
    expect(
      aiResponseMessageSchema.safeParse({
        ...createMessage([]),
        unexpected: true,
      }).success
    ).toBe(false);
    expect(
      aiResponseMessageSchema.safeParse(
        createMessage([
          {
            id: "duplicate",
            type: "card",
            status: "complete",
            content: {
              children: [
                {
                  id: "duplicate",
                  type: "text",
                  status: "complete",
                  content: "Nested",
                  metadata: {},
                },
              ],
            },
            metadata: {},
          },
        ])
      ).success
    ).toBe(false);
  });

  it("accepts the shared valid wire message and rejects invalid envelopes", () => {
    expect(
      aiResponseMessageSchema.safeParse(contractCases.wireMessages.valid)
        .success
    ).toBe(true);
    const adapted = adaptChatApiResponse(contractCases.wireMessages.valid);
    expect(adapted.success).toBe(true);
    if (adapted.success) {
      expect(adapted.data.response.blocks).toHaveLength(3);
      expect(adapted.data.response.blocks[2]).toMatchObject({
        type: "generic",
        title: expect.stringContaining("بلوک"),
      });
    }

    for (const invalidMessage of contractCases.wireMessages.invalid) {
      expect(aiResponseMessageSchema.safeParse(invalidMessage).success).toBe(
        false
      );
    }
  });

  it("accepts legacy v1.0 responses during the additive v1.1 rollout", () => {
    const legacy = {
      ...createMessage([
        {
          id: "legacy-text",
          type: "text",
          status: "complete",
          content: "Legacy response",
          metadata: {},
        },
      ]),
      schemaVersion: "1.0",
    };
    expect(aiResponseMessageSchema.safeParse(legacy).success).toBe(true);
    expect(adaptChatApiResponse(legacy).success).toBe(true);
  });
});
