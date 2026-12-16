import { describe, expect, it, vi } from "vitest";
import {
  adaptChatApiResponse,
  adaptMockBlocks,
} from "@/lib/adapters/chat-response.adapter";

describe("chat response adapter", () => {
  it("adds the versioned internal envelope to the unchanged API payload", () => {
    expect(
      adaptChatApiResponse({
        messageId: "message-1",
        blocks: [{ type: "text", content: "Hello" }],
      })
    ).toEqual({
      success: true,
      data: {
        messageId: "message-1",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Hello" }],
        },
      },
    });
  });

  it("unwraps the approved response contract for the existing renderer", () => {
    expect(
      adaptChatApiResponse({
        schemaVersion: "1.0",
        messageId: "message-contract",
        requestId: "request-contract",
        status: "complete",
        blocks: [
          {
            id: "text-1",
            type: "text",
            status: "complete",
            content: "Hello from the contract",
            metadata: {},
          },
          {
            id: "card-1",
            type: "card",
            status: "complete",
            content: {
              title: "Summary",
              children: [
                {
                  id: "card-text",
                  type: "text",
                  status: "complete",
                  content: "Nested text",
                  metadata: {},
                },
              ],
            },
            metadata: {},
          },
        ],
        metadata: { createdAt: "2026-12-07T10:00:00Z" },
      })
    ).toEqual({
      success: true,
      data: {
        messageId: "message-contract",
        requestId: "request-contract",
        status: "complete",
        error: undefined,
        response: {
          version: 1,
          blocks: [
            { type: "text", content: "Hello from the contract" },
            {
              type: "card",
              title: "Summary",
              children: [{ type: "text", content: "Nested text" }],
            },
          ],
        },
      },
    });
  });

  it("logs invalid block diagnostics without logging its text values", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      adaptChatApiResponse({
        schemaVersion: "1.1",
        messageId: "invalid-form-message",
        requestId: "invalid-form-request",
        status: "complete",
        blocks: [
          {
            id: "invalid-form",
            type: "form",
            status: "error",
            content: {
              fields: [
                {
                  fieldType: "radio",
                  name: "q1",
                  label: "Private question",
                  "Private user's name": "Alice",
                },
              ],
            },
            metadata: {
              diagnostics: {
                code: "UNSUPPORTED_FORM_FIELD",
                path: ["fields", 0, "Private user's name"],
              },
            },
            error: {
              code: "INVALID_BLOCK_CONTENT",
              message: "Invalid form block.",
              retryable: false,
            },
          },
        ],
        metadata: { createdAt: "2026-12-08T08:00:00Z" },
      });

      expect(warn).toHaveBeenCalledWith(
        "[ai-chat] Invalid AI response block",
        expect.objectContaining({
          type: "form",
          diagnostics: {
            code: "UNSUPPORTED_FORM_FIELD",
            path: ["fields", 0, "[unknown field]"],
          },
          contentShape: {
            type: "object",
            keys: {
              fields: {
                type: "array",
                length: 1,
                items: [
                  {
                    type: "object",
                    keys: {
                      fieldType: {
                        type: "string",
                        length: 5,
                        value: "[other]",
                      },
                      name: { type: "string", length: 2 },
                      label: { type: "string", length: 16 },
                    },
                    unknownKeyCount: 1,
                  },
                ],
              },
            },
          },
        }),
      );
      expect(warn).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(warn.mock.calls)).not.toContain("Private question");
      expect(JSON.stringify(warn.mock.calls)).not.toContain("Private user's name");
      expect(JSON.stringify(warn.mock.calls)).not.toContain("Alice");
    } finally {
      warn.mockRestore();
    }
  });

  it("preserves error data and routes unknown contract blocks to the generic renderer", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.0",
      messageId: "message-partial",
      requestId: "request-partial",
      status: "complete",
      blocks: [
        {
          id: "bad-image",
          type: "image",
          status: "error",
          content: { url: "javascript:alert(1)" },
          metadata: { diagnostics: { code: "UNSAFE_URL" } },
          error: {
            code: "INVALID_BLOCK_CONTENT",
            message: "Invalid block content.",
            retryable: false,
          },
        },
        {
          id: "good-text",
          type: "text",
          status: "complete",
          content: "Healthy sibling",
          metadata: {},
        },
        {
          id: "future",
          type: "future_block",
          status: "complete",
          content: { value: 1 },
          metadata: {},
        },
      ],
      metadata: { createdAt: "2026-12-07T10:00:00Z" },
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          blocks: [
            {
              type: "generic",
              title: "جزئیات بلوک image",
              sourceType: "image",
              status: "invalid",
              diagnostics: [
                {
                  code: "UNSAFE_URL",
                  message: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
                },
              ],
            },
            { type: "text", content: "Healthy sibling" },
            {
              type: "generic",
              title: "داده‌های بلوک future_block",
              sourceType: "future_block",
              status: "unsupported",
              data: { value: 1 },
            },
          ],
        },
      },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.response.blocks[0]).toMatchObject({
        data: {
          raw: {
            content: { url: "javascript:alert(1)" },
          },
        },
      });
    }
  });

  it("shows generic safe fallbacks for invalid and unknown legacy blocks", () => {
    const result = adaptChatApiResponse({
      messageId: "message-2",
      blocks: [
        { type: "image", url: "javascript:alert(1)", alt: "unsafe" },
        { type: "text", content: "Still displayed" },
        { type: "future-block", data: {} },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.response.blocks).toEqual([
        {
          type: "generic",
          title: "جزئیات بلوک image",
          sourceType: "image",
          status: "invalid",
          diagnostics: [
            {
              code: "INVALID_BLOCK_FALLBACK",
              message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
            },
          ],
          data: {
            blockType: "image",
            message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
            summary: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
            compact: false,
            raw: {
              type: "image",
              url: "javascript:alert(1)",
              alt: "unsafe",
            },
          },
        },
        { type: "text", content: "Still displayed" },
        {
          type: "generic",
          title: "جزئیات بلوک future-block",
          sourceType: "future-block",
          status: "unsupported",
          diagnostics: [
            {
              code: "UNKNOWN_BLOCK_TYPE",
              message: "برای این نوع بلوک، نمایشگر اختصاصی موجود نیست.",
            },
          ],
          data: {
            blockType: "future-block",
            message: "برای این نوع بلوک، نمایشگر اختصاصی موجود نیست.",
            summary: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
            compact: false,
            raw: { type: "future-block", data: {} },
          },
        },
      ]);
    }
  });

  it("renders bounded unknown fields from block diagnostics as separate recovered data", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "recovered-message",
      requestId: "recovered-request",
      status: "complete",
      blocks: [
        {
          id: "custom-block",
          type: "custom",
          status: "complete",
          content: {
            component: "InfoCard",
            props: { title: "Safe", body: "Visible" },
          },
          metadata: {
            diagnostics: {
              code: "CONTENT_NORMALIZED",
              changes: [
                {
                  code: "UNKNOWN_FIELD_IGNORED",
                  path: ["props", "extra"],
                  preservedValue: { nested: ["kept"] },
                },
              ],
            },
          },
        },
      ],
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
    });
    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          blocks: [
            { type: "custom", component: "InfoCard" },
            {
              type: "generic",
              status: "recovered",
              data: {
                fields: [
                  {
                    sourceType: "custom",
                    path: ["props", "extra"],
                    value: { nested: ["kept"] },
                  },
                ],
              },
            },
          ],
        },
      },
    });
  });

  it("does not pass the preserved provider output to renderer blocks", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "raw-metadata-message",
      requestId: "raw-metadata-request",
      status: "complete",
      blocks: [
        {
          id: "text",
          type: "text",
          status: "complete",
          content: "Visible",
          metadata: {},
        },
      ],
      metadata: {
        createdAt: "2026-12-08T08:00:00Z",
        extensions: { rawOutput: { private: "not rendered" } },
      },
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Visible" }],
        },
      },
    });
  });

  it("preserves valid card and form blocks using the API contract", () => {
    const result = adaptChatApiResponse({
      messageId: "message-3",
      blocks: [
        {
          type: "card",
          children: [{ type: "text", content: "Card body" }],
        },
        {
          type: "form",
          title: "Feedback",
          fields: [
            { fieldType: "text", name: "feedback", label: "Your feedback" },
          ],
        },
      ],
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          blocks: [
            {
              type: "card",
              children: [{ type: "text", content: "Card body" }],
            },
            {
              type: "form",
              title: "Feedback",
              fields: [
                { fieldType: "text", name: "feedback", label: "Your feedback" },
              ],
            },
          ],
        },
      },
    });
  });

  it("normalizes common generated card and personality-form shapes", () => {
    const rawBlocks = [
      ...Array.from({ length: 5 }, (_, index) => ({
        type: "card",
        title: `Dimension ${index + 1}`,
        content: `Description ${index + 1}`,
      })),
      {
        type: "form",
        title: "Personality questionnaire",
        fields: [
          {
            type: "radio",
            id: "q1",
            question: "I enjoy meeting new people.",
            options: ["1", "2", "3", "4", "5"],
          },
          {
            type: "select",
            id: "q2",
            question: "I finish tasks on time.",
            options: [
              { value: "1", label: "Disagree" },
              { value: "5", label: "Agree" },
            ],
          },
        ],
      },
    ];
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "personality-test",
      requestId: "personality-request",
      status: "complete",
      blocks: rawBlocks.map((block, index) => {
        const { type, ...content } = block;
        return {
          id: `block-${index}`,
          type,
          status: "complete",
          content,
          metadata: {},
        };
      }),
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.response.blocks.slice(0, 5)).toEqual(
        Array.from({ length: 5 }, (_, index) => ({
          type: "card",
          title: `Dimension ${index + 1}`,
          children: [
            { type: "text", content: `Description ${index + 1}` },
          ],
        })),
      );
      expect(result.data.response.blocks[5]).toMatchObject({
        type: "form",
        fields: [
          {
            fieldType: "select",
            name: "q1",
            label: "I enjoy meeting new people.",
            options: [
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3" },
              { value: "4", label: "4" },
              { value: "5", label: "5" },
            ],
          },
          {
            fieldType: "select",
            name: "q2",
            label: "I finish tasks on time.",
          },
        ],
      });
    }
  });

  it("coerces card blocks that misplaced form fields into interactive forms", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "card-form",
      requestId: "card-form-request",
      status: "complete",
      blocks: [
        {
          id: "block-1",
          type: "card",
          status: "complete",
          content: {
            title: "فرم بازخورد",
            fields: [
              { fieldType: "text", name: "feedback", label: "نظر شما" },
            ],
          },
          metadata: {},
        },
      ],
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.response.blocks[0]).toMatchObject({
      type: "form",
      title: "فرم بازخورد",
      fields: [{ name: "feedback", label: "نظر شما" }],
    });
  });

  it("extracts an embedded JSON form from assistant text blocks", () => {
    const result = adaptChatApiResponse({
      messageId: "embedded-form",
      blocks: [
        {
          type: "text",
          content: `فرم را این‌جا پر کنید:\n\`\`\`json\n${JSON.stringify({
            type: "form",
            title: "Embedded form",
            fields: [
              { fieldType: "text", name: "name", label: "نام" },
            ],
          })}\n\`\`\``,
        },
      ],
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.response.blocks.some((b) => b.type === "form")).toBe(
      true,
    );
  });

  it("preserves malformed card and form data without dropping valid siblings", () => {
    const result = adaptChatApiResponse({
      messageId: "message-4",
      blocks: [
        { type: "card", title: "Missing children" },
        { type: "text", content: "Healthy sibling" },
        {
          type: "form",
          title: "Invalid field",
          fields: [{ fieldType: "text", name: "", label: "Name" }],
        },
      ],
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          blocks: [
            {
              type: "generic",
              title: "Missing children",
              diagnostics: [
                {
                  code: "INVALID_BLOCK_FALLBACK",
                  message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
                },
              ],
              data: {
                blockType: "card",
                title: "Missing children",
                message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
                raw: { type: "card", title: "Missing children" },
              },
            },
            { type: "text", content: "Healthy sibling" },
            {
              type: "generic",
              title: "Invalid field",
              diagnostics: [
                {
                  code: "INVALID_BLOCK_FALLBACK",
                  message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
                },
              ],
              data: {
                blockType: "form",
                title: "Invalid field",
                message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
                raw: {
                  type: "form",
                  title: "Invalid field",
                  fields: [{ fieldType: "text", name: "", label: "Name" }],
                },
              },
            },
          ],
        },
      },
    });
  });

  it("preserves long valid text blocks", () => {
    const content = "A".repeat(20_000);
    const result = adaptChatApiResponse({
      messageId: "message-5",
      blocks: [{ type: "text", content }],
    });

    expect(result).toMatchObject({
      success: true,
      data: { response: { blocks: [{ type: "text", content }] } },
    });
  });

  it("keeps the response valid and preserves later roots when nested nodes exceed the limit", () => {
    const result = adaptChatApiResponse({
      messageId: "message-6",
      blocks: [
        ...Array.from({ length: 8 }, (_, cardIndex) => ({
          type: "card",
          title: `Card ${cardIndex}`,
          children: Array.from({ length: 12 }, (_, childIndex) => ({
            type: "text",
            content: `Card ${cardIndex} child ${childIndex}`,
          })),
        })),
        { type: "text", content: "Last healthy root" },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.response.blocks.at(-1)).toEqual({
        type: "text",
        content: "Last healthy root",
      });

      const countNodes = (
        blocks: Array<{ children?: Array<{ children?: unknown[] }> }>
      ): number =>
        blocks.reduce(
          (count, block) =>
            count +
            1 +
            (block.children
              ? countNodes(block.children as Array<{ children?: unknown[] }>)
              : 0),
          0
        );
      expect(countNodes(result.data.response.blocks)).toBeLessThanOrEqual(100);
    }
  });

  it("rejects malformed or empty response envelopes", () => {
    expect(adaptChatApiResponse({ messageId: "missing-blocks" })).toMatchObject({
      success: false,
    });
    expect(
      adaptChatApiResponse({ messageId: "empty", blocks: [] })
    ).toMatchObject({ success: false });
  });

  it("validates mock blocks using the same schema adapter", () => {
    expect(
      adaptMockBlocks("mock-1", [{ type: "text", content: "Mock" }])
    ).toMatchObject({
      success: true,
      data: {
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Mock" }],
        },
      },
    });
  });

  it("preserves validationCode, error details, and raw block.invalid envelopes", () => {
    const invalidCard = {
      id: "card-invalid",
      type: "card",
      status: "error",
      content: { title: "Broken KPI" },
      metadata: {
        diagnostics: {
          code: "INVALID_BLOCK_CONTENT",
          validationCode: "INVALID_CHILDREN",
          path: ["children"],
        },
      },
      error: {
        code: "INVALID_BLOCK_CONTENT",
        message: "محتوای این بلوک معتبر یا مجاز نیست.",
        retryable: false,
        details: {
          path: ["children"],
          validationCode: "INVALID_CHILDREN",
        },
      },
    } as const;

    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "message-invalid-card",
      requestId: "request-invalid-card",
      status: "complete",
      blocks: [invalidCard],
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    const block = result.data.response.blocks[0];
    expect(block).toMatchObject({
      type: "generic",
      title: "Broken KPI",
      status: "invalid",
      diagnostics: [
        {
          code: "INVALID_CHILDREN",
          message: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
        },
      ],
      data: {
        blockType: "card",
        title: "Broken KPI",
        validationCode: "INVALID_CHILDREN",
        compact: false,
      },
    });
    expect(block.type === "generic" && block.data.error).toMatchObject({
      details: { validationCode: "INVALID_CHILDREN" },
    });
    expect(block.type === "generic" && block.data.raw).toMatchObject({
      id: "card-invalid",
      status: "error",
    });
  });

  it("marks nested invalid grid children as compact without breaking siblings", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "dashboard",
      requestId: "dashboard-request",
      status: "complete",
      blocks: [
        {
          id: "grid-1",
          type: "grid",
          status: "complete",
          content: {
            columns: 2,
            children: [
              {
                id: "card-bad",
                type: "card",
                status: "error",
                content: { title: "Broken" },
                metadata: {
                  diagnostics: {
                    code: "INVALID_BLOCK_CONTENT",
                    validationCode: "INVALID_CHILDREN",
                    path: ["children"],
                  },
                },
                error: {
                  code: "INVALID_BLOCK_CONTENT",
                  message: "محتوای این بلوک معتبر یا مجاز نیست.",
                  retryable: false,
                  details: {
                    path: ["children"],
                    validationCode: "INVALID_CHILDREN",
                  },
                },
              },
              {
                id: "card-ok",
                type: "card",
                status: "complete",
                content: {
                  title: "Healthy",
                  children: [
                    {
                      id: "text-1",
                      type: "text",
                      status: "complete",
                      content: "KPI ok",
                      metadata: {},
                    },
                  ],
                },
                metadata: {},
              },
            ],
          },
          metadata: {},
        },
      ],
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    const grid = result.data.response.blocks[0];
    expect(grid).toMatchObject({
      type: "grid",
      columns: 2,
    });
    if (grid.type !== "grid" || !grid.children) {
      throw new Error("expected grid children");
    }
    expect(grid.children[0]).toMatchObject({
      type: "generic",
      title: "Broken",
      data: { compact: true, validationCode: "INVALID_CHILDREN" },
    });
    expect(grid.children[1]).toMatchObject({
      type: "card",
      title: "Healthy",
    });
  });

  it("isolates malformed block envelopes while retaining healthy siblings", () => {
    const result = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "message-recoverable",
      requestId: "request-recoverable",
      status: "complete",
      blocks: [
        {
          id: "duplicate-id",
          type: "text",
          status: "complete",
          content: "Healthy sibling",
          metadata: {},
          providerExtra: "ignored",
        },
        {
          id: "duplicate-id",
          type: "image",
          status: "complete",
          content: { url: "javascript:alert(1)", alt: "unsafe" },
          metadata: {},
          providerExtra: "ignored",
        },
      ],
      metadata: { createdAt: "2026-12-08T08:00:00Z" },
      providerEnvelopeExtra: true,
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        response: {
          blocks: [
            { type: "text", content: "Healthy sibling" },
            {
              type: "generic",
              data: {
                blockType: "image",
              },
            },
          ],
        },
      },
    });
  });
});
