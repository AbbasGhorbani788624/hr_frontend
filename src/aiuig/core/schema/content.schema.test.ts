import { describe, expect, it } from "vitest";
import {
  contentBlockSchema,
  contentBlocksSchema,
  generativeUIResponseSchema,
  MAX_JSON_DEPTH_EXPORT,
  parseContentBlocks,
} from "./content.schema";
import {
  MAX_COMPOSITION_DEPTH,
  MAX_CONTAINER_CHILDREN,
} from "./composition-limits";

function parseJsonValue(data: unknown) {
  return contentBlockSchema.safeParse({ type: "json", data });
}

function nestJsonValue(
  kind: "array" | "object",
  depth: number,
  value: unknown
) {
  let nested = value;
  for (let index = 0; index < depth; index += 1) {
    nested = kind === "array" ? [nested] : { child: nested };
  }
  return nested;
}

describe("jsonBlockSchema JSON values", () => {
  it("accepts all scalar JSON types", () => {
    expect(parseJsonValue("text").success).toBe(true);
    expect(parseJsonValue(42).success).toBe(true);
    expect(parseJsonValue(true).success).toBe(true);
    expect(parseJsonValue(null).success).toBe(true);
  });

  it("accepts arrays, nested arrays, objects, and nested objects", () => {
    expect(parseJsonValue([1, "two", false, null]).success).toBe(true);
    expect(parseJsonValue([[1], [2, [3]]]).success).toBe(true);
    expect(parseJsonValue({ name: "Ada", active: true }).success).toBe(true);
    expect(
      parseJsonValue({ account: { preferences: { enabled: true } } }).success
    ).toBe(true);
  });

  it("accepts JSON at the maximum depth and rejects values beyond it", () => {
    const atLimit = nestJsonValue("array", MAX_JSON_DEPTH_EXPORT, "leaf");
    const overLimit = nestJsonValue(
      "object",
      MAX_JSON_DEPTH_EXPORT + 1,
      "leaf"
    );

    expect(parseJsonValue(atLimit).success).toBe(true);
    expect(parseJsonValue(overLimit).success).toBe(false);
  });

  it("preserves the maximum array length and object key length", () => {
    expect(parseJsonValue(Array.from({ length: 500 }, () => null)).success).toBe(
      true
    );
    expect(parseJsonValue(Array.from({ length: 501 }, () => null)).success).toBe(
      false
    );
    expect(parseJsonValue({ ["k".repeat(201)]: "value" }).success).toBe(false);
  });
});

describe("contentBlockSchema composable blocks", () => {
  it("accepts a valid nested layout/grid/card tree", () => {
    const block = {
      type: "layout",
      direction: "column",
      children: [
        {
          type: "grid",
          columns: 2,
          children: [
            {
              type: "card",
              title: "KPI",
              children: [{ type: "text", content: "Hello" }],
            },
            {
              type: "custom",
              component: "StatCard",
              props: { label: "Users", value: 10 },
            },
          ],
        },
      ],
    };
    expect(contentBlockSchema.safeParse(block).success).toBe(true);
  });

  it("rejects layout with too many children", () => {
    const children = Array.from({ length: MAX_CONTAINER_CHILDREN + 1 }, () => ({
      type: "text",
      content: "x",
    }));
    const block = {
      type: "layout",
      direction: "column",
      children,
    };
    expect(contentBlockSchema.safeParse(block).success).toBe(false);
  });

  it("rejects composition deeper than MAX_COMPOSITION_DEPTH", () => {
    let inner: Record<string, unknown> = { type: "text", content: "deep" };
    for (let i = 0; i <= MAX_COMPOSITION_DEPTH; i++) {
      inner = {
        type: "card",
        children: [inner],
      };
    }
    const result = contentBlocksSchema.safeParse([inner]);
    expect(result.success).toBe(false);
  });

  it("rejects nested child blocks with illegal component identifiers", () => {
    const block = {
      type: "card",
      children: [
        {
          type: "custom",
          component: "<script>alert(1)</script>",
          props: {},
        },
      ],
    };
    expect(contentBlockSchema.safeParse(block).success).toBe(false);
  });

  it("accepts unknown custom names that match the identifier format", () => {
    const block = {
      type: "custom",
      component: "NotARealComponent",
      props: { label: "x" },
    };
    expect(contentBlockSchema.safeParse(block).success).toBe(true);
  });

  it("rejects function values in custom props", () => {
    const result = contentBlockSchema.safeParse({
      type: "custom",
      component: "StatCard",
      props: { label: "Users", value: 1, onClick: () => undefined },
    });
    expect(result.success).toBe(false);
  });

  it("preserves existing leaf block validation", () => {
    const result = contentBlockSchema.safeParse({
      type: "text",
      content: "Still works",
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown fields and unknown block types", () => {
    const parsed = contentBlockSchema.safeParse({
      type: "text",
      content: "Safe content",
      html: "<script>unsafe()</script>",
    });
    expect(parsed.success).toBe(false);
    expect(contentBlockSchema.safeParse({ type: "unknown" }).success).toBe(false);
  });

  it("rejects unsafe or oversized JSON objects", () => {
    const unsafeKey = JSON.parse('{"constructor":"unsafe"}');
    const oversizedObject = Object.fromEntries(
      Array.from({ length: 501 }, (_, index) => [`key-${index}`, index])
    );

    expect(parseJsonValue(unsafeKey).success).toBe(false);
    expect(parseJsonValue(oversizedObject).success).toBe(false);
  });

  it("enforces form field bounds, uniqueness, and strict fields", () => {
    const invalidForms = [
      {
        type: "form",
        title: "Bad length",
        fields: [
          {
            fieldType: "text",
            name: "name",
            label: "Name",
            minLength: 5,
            maxLength: 2,
          },
        ],
      },
      {
        type: "form",
        title: "Duplicate names",
        fields: [
          { fieldType: "text", name: "name", label: "First" },
          { fieldType: "text", name: "name", label: "Second" },
        ],
      },
      {
        type: "form",
        title: "Bad number",
        fields: [
          {
            fieldType: "number",
            name: "age",
            label: "Age",
            min: 10,
            max: 1,
            step: 0,
          },
        ],
      },
      {
        type: "form",
        title: "Duplicate options",
        fields: [
          {
            fieldType: "select",
            name: "choice",
            label: "Choice",
            options: [
              { value: "same", label: "First" },
              { value: "same", label: "Second" },
            ],
          },
        ],
      },
      {
        type: "form",
        title: "Unexpected field",
        fields: [
          { fieldType: "text", name: "name", label: "Name", onChange: "run" },
        ],
      },
    ];

    for (const form of invalidForms) {
      expect(contentBlockSchema.safeParse(form).success).toBe(false);
    }
  });

  it("validates form defaults and simple conditions against unconditional source fields", () => {
    const validForm = {
      type: "form",
      title: "Profile",
      fields: [
        {
          fieldType: "select",
          name: "role",
          label: "Role",
          defaultValue: "member",
          options: [
            { value: "member", label: "Member" },
            { value: "admin", label: "Admin" },
          ],
        },
        {
          fieldType: "textarea",
          name: "details",
          label: "Details",
          defaultValue: "More info",
          visibleWhen: { field: "role", equals: "member" },
        },
      ],
    };
    expect(contentBlockSchema.safeParse(validForm).success).toBe(true);

    const invalidForms = [
      {
        ...validForm,
        fields: [
          validForm.fields[0],
          {
            ...validForm.fields[1],
            visibleWhen: { field: "missing", equals: "member" },
          },
        ],
      },
      {
        ...validForm,
        fields: [
          {
            ...validForm.fields[0],
            defaultValue: "owner",
          },
        ],
      },
      {
        ...validForm,
        fields: [
          {
            ...validForm.fields[0],
            fieldType: "file",
          },
        ],
      },
    ];
    for (const form of invalidForms) {
      expect(contentBlockSchema.safeParse(form).success).toBe(false);
    }
  });

  it("checks numeric chart values and supports empty data states", () => {
    expect(
      contentBlockSchema.safeParse({
        type: "chart",
        chartType: "line",
        data: [{ month: "Jan", total: "not numeric" }],
        yKey: "total",
      }).success
    ).toBe(false);
    expect(
      contentBlockSchema.safeParse({
        type: "chart",
        chartType: "line",
        data: [],
      }).success
    ).toBe(true);
    expect(
      contentBlockSchema.safeParse({
        type: "layout",
        direction: "column",
        children: [],
      }).success
    ).toBe(true);
  });

  it("enforces the versioned response envelope and preserves parse API behavior", () => {
    expect(
      generativeUIResponseSchema.safeParse({
        version: 1,
        blocks: [{ type: "text", content: "Hello" }],
      }).success
    ).toBe(true);
    expect(
      generativeUIResponseSchema.safeParse({
        version: 2,
        blocks: [],
      }).success
    ).toBe(false);
    expect(parseContentBlocks([{ type: "text", content: "Hello" }])).toEqual([
      { type: "text", content: "Hello" },
    ]);
    expect(() => parseContentBlocks([{ type: "unknown" }])).toThrow(
      /Invalid content blocks/i
    );
  });

  it("accepts bounded generic data with an explicit independent render status", () => {
    expect(
      contentBlockSchema.safeParse({
        type: "generic",
        title: "Unknown data",
        sourceType: "future_report",
        status: "recovered",
        diagnostics: [
          {
            code: "UNKNOWN_FIELD_PRESERVED",
            message: "The value was retained for display.",
            path: ["props", "extra"],
          },
        ],
        data: { nested: [{ value: true }, null] },
      }).success
    ).toBe(true);
    expect(
      contentBlockSchema.safeParse({
        type: "generic",
        data: {},
      }).success
    ).toBe(false);
  });

  it("limits the number of root blocks", () => {
    const tooMany = Array.from({ length: 101 }, () => ({
      type: "text",
      content: "x",
    }));
    expect(contentBlocksSchema.safeParse(tooMany).success).toBe(false);
  });
});
