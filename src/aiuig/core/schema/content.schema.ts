import { z } from "zod";
import {
  MAX_COMPOSITION_DEPTH,
  MAX_COMPOSITION_NODES,
  MAX_CONTAINER_CHILDREN,
  validateCompositionTree,
} from "./composition-limits";
import { isSafeHttpUrl } from "../utils/validate-url";
import type {
  ContentBlock,
  GenerativeUIResponse,
} from "../types/content";

const gapSchema = z.enum(["sm", "md", "lg"]);

const MAX_TEXT = 50_000;
const MAX_ROWS = 500;
const MAX_COLUMNS = 50;
const MAX_CHART_POINTS = 500;
const MAX_JSON_DEPTH = 20;
const MAX_ARRAY_ITEMS = 500;
const RESERVED_JSON_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const safeUrl = z
  .string()
  .max(2048)
  .refine(isSafeHttpUrl, { message: "URL must use http or https" });

export const jsonObjectKeySchema = z
  .string()
  .max(200)
  .refine((key) => !RESERVED_JSON_KEYS.has(key), {
    message: "JSON object key is not allowed",
  });

function createJsonValueSchema(): z.ZodType<unknown> {
  const schemas: z.ZodType<unknown>[] = new Array(MAX_JSON_DEPTH + 1);

  for (let depth = MAX_JSON_DEPTH; depth >= 0; depth -= 1) {
    const scalarSchema = z.union([
      z.string().max(10_000),
      z.number().finite(),
      z.boolean(),
      z.null(),
    ]);

    if (depth === MAX_JSON_DEPTH) {
      schemas[depth] = scalarSchema;
      continue;
    }

    const childSchema = schemas[depth + 1];
    if (!childSchema) {
      throw new Error("JSON value schema depth was not initialized.");
    }
    const lazyChildSchema = z.lazy(() => childSchema);

    schemas[depth] = z.union([
      scalarSchema,
      z.array(lazyChildSchema).max(MAX_ARRAY_ITEMS),
      z
        .record(jsonObjectKeySchema, lazyChildSchema)
        .refine((value) => Object.keys(value).length <= MAX_ARRAY_ITEMS, {
          message: "JSON object has too many properties",
        }),
    ]);
  }

  const rootSchema = schemas[0];
  if (!rootSchema) {
    throw new Error("JSON value schema root was not initialized.");
  }
  return rootSchema;
}

export const jsonValueSchema = createJsonValueSchema();
const jsonValue = jsonValueSchema;

export const tableColumnSchema = z
  .object({
    key: z.string().min(1).max(100),
    label: z.string().min(1).max(200),
    align: z.enum(["left", "center", "right"]).optional(),
  })
  .strict();

export const chartSeriesSchema = z
  .object({
    key: z.string().min(1).max(100),
    name: z.string().max(200).optional(),
    color: z
      .string()
      .max(50)
      .regex(
        /^(#[\da-f]{3,8}|[a-z]{1,20}|var\(--gui-chart-[1-6]\)|rgba?\([\d.,%/\s]+\)|hsla?\([\d.,%/\s]+\))$/i,
        { message: "Chart color must be a CSS color value" }
      )
      .optional(),
  })
  .strict();

const latSchema = z.number().min(-90).max(90);
const lngSchema = z.number().min(-180).max(180);
const formConditionValueSchema = z.union([
  z.string().max(5000),
  z.number().finite(),
  z.boolean(),
]);
const formConditionSchema = z
  .object({
    field: z.string().min(1).max(100),
    equals: formConditionValueSchema,
  })
  .strict();

export const formFieldSchema = z
  .discriminatedUnion("fieldType", [
    z
      .object({
        fieldType: z.literal("text"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        placeholder: z.string().max(500).optional(),
        minLength: z.number().int().min(0).max(5000).optional(),
        maxLength: z.number().int().min(0).max(5000).optional(),
        defaultValue: z.string().max(5000).optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("email"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        placeholder: z.string().max(500).optional(),
        defaultValue: z.string().email().max(320).optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("number"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        min: z.number().finite().optional(),
        max: z.number().finite().optional(),
        step: z.number().finite().optional(),
        defaultValue: z.number().finite().optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("textarea"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        placeholder: z.string().max(500).optional(),
        rows: z.number().int().min(2).max(20).optional(),
        defaultValue: z.string().max(10_000).optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("select"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        options: z
          .array(
            z
              .object({
                value: z.string().min(1).max(200),
                label: z.string().min(1).max(200),
              })
              .strict()
          )
          .min(1)
          .max(50),
        defaultValue: z.string().min(1).max(200).optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("checkbox"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        required: z.boolean().optional(),
        defaultValue: z.boolean().optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
    z
      .object({
        fieldType: z.literal("goal_rating"),
        name: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        successCriteria: z.string().max(2000).optional(),
        goalTitle: z.string().max(200).optional(),
        required: z.boolean().optional(),
        levels: z
          .array(
            z
              .object({
                value: z.string().min(1).max(20),
                label: z.string().min(1).max(200),
                description: z.string().max(2000).optional(),
              })
              .strict(),
          )
          .min(2)
          .max(10),
        defaultValue: z.string().min(1).max(20).optional(),
        visibleWhen: formConditionSchema.optional(),
      })
      .strict(),
  ])
  .superRefine((field, ctx) => {
    if (
      field.fieldType === "text" &&
      field.minLength !== undefined &&
      field.maxLength !== undefined &&
      field.minLength > field.maxLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minLength"],
        message: "minLength must not exceed maxLength",
      });
    }

    if (field.fieldType === "number") {
      if (
        field.min !== undefined &&
        field.max !== undefined &&
        field.min > field.max
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["min"],
          message: "min must not exceed max",
        });
      }
      if (field.step !== undefined && field.step <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["step"],
          message: "step must be greater than zero",
        });
      }
    }

    if (field.defaultValue !== undefined) {
      if (field.fieldType === "text") {
        if (
          (field.minLength !== undefined &&
            field.defaultValue.length < field.minLength) ||
          (field.maxLength !== undefined &&
            field.defaultValue.length > field.maxLength) ||
          (field.required && field.defaultValue.length === 0)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["defaultValue"],
            message: "Default value does not satisfy text constraints",
          });
        }
      } else if (field.fieldType === "number") {
        if (
          (field.min !== undefined && field.defaultValue < field.min) ||
          (field.max !== undefined && field.defaultValue > field.max) ||
          (field.step !== undefined &&
            Math.abs(
              (field.defaultValue - (field.min ?? 0)) / field.step -
                Math.round(
                  (field.defaultValue - (field.min ?? 0)) / field.step
                )
            ) > 1e-8)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["defaultValue"],
            message: "Default value is outside the number range",
          });
        }
      } else if (
        field.fieldType === "select" &&
        !field.options.some((option) => option.value === field.defaultValue)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["defaultValue"],
          message: "Default value must match a select option",
        });
      } else if (
        field.fieldType === "textarea" &&
        field.required &&
        field.defaultValue.length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["defaultValue"],
          message: "Required textarea default must not be empty",
        });
      } else if (
        field.fieldType === "checkbox" &&
        field.required &&
        field.defaultValue !== true
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["defaultValue"],
          message: "Required checkbox default must be true",
        });
      }
    }

    if (field.visibleWhen && field.visibleWhen.field === field.name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["visibleWhen", "field"],
        message: "A field cannot depend on itself",
      });
    }

    if (field.fieldType === "select") {
      const optionValues = new Set<string>();
      for (const [index, option] of field.options.entries()) {
        if (optionValues.has(option.value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["options", index, "value"],
            message: "Select option values must be unique",
          });
        }
        optionValues.add(option.value);
      }
    }
  });

/** Identifier the model may select; existence is checked by the component registry at render. */
export const CUSTOM_COMPONENT_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
export const CUSTOM_COMPONENT_NAME_MAX = 100;

export const customComponentNameSchema = z
  .string()
  .min(1)
  .max(CUSTOM_COMPONENT_NAME_MAX)
  .regex(CUSTOM_COMPONENT_NAME_PATTERN, {
    message:
      "Custom component names must start with a letter and contain only letters, digits, or underscores",
  });

export const statCardPropsSchema = z
  .object({
    label: z.string().max(500),
    value: z.union([z.string(), z.number().finite()]),
    hint: z.string().optional(),
    trend: z.string().optional(),
  })
  .strict();

export const progressCardPropsSchema = z
  .object({
    title: z.string(),
    value: z.number().finite(),
    max: z.number().finite().optional(),
    description: z.string().optional(),
  })
  .strict();

export const infoCardPropsSchema = z
  .object({
    title: z.string(),
    body: z.string(),
    variant: z.enum(["default", "warning"]).optional(),
  })
  .strict();

export const textBlockSchema = z
  .object({
    type: z.literal("text"),
    content: z.string().max(MAX_TEXT),
  })
  .strict();

export const tableBlockSchema = z
  .object({
    type: z.literal("table"),
    title: z.string().max(500).optional(),
    columns: z.array(tableColumnSchema).min(1).max(MAX_COLUMNS),
    rows: z.array(z.record(jsonObjectKeySchema, jsonValue)).max(MAX_ROWS),
  })
  .strict()
  .superRefine((block, ctx) => {
    const keys = new Set<string>();
    for (const [index, column] of block.columns.entries()) {
      if (keys.has(column.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["columns", index, "key"],
          message: "Table column keys must be unique",
        });
      }
      keys.add(column.key);
    }
  });

export const chartBlockSchema = z
  .object({
    type: z.literal("chart"),
    chartType: z.enum(["bar", "line", "area", "pie"]),
    title: z.string().max(500).optional(),
    description: z.string().max(2000).optional(),
    data: z.array(z.record(jsonObjectKeySchema, jsonValue)).max(MAX_CHART_POINTS),
    xKey: z.string().max(100).optional(),
    yKey: z.string().max(100).optional(),
    nameKey: z.string().max(100).optional(),
    valueKey: z.string().max(100).optional(),
    series: z.array(chartSeriesSchema).max(20).optional(),
  })
  .strict()
  .superRefine((block, ctx) => {
    const numericKeys = block.data.length
      ? Object.keys(block.data[0]).filter((key) =>
          block.data.every(
            (row) => typeof row[key] === "number" && Number.isFinite(row[key])
          )
        )
      : [];
    const valueKeys =
      block.chartType === "pie"
        ? [block.valueKey ?? numericKeys[0]].filter(
            (key): key is string => key !== undefined
          )
        : block.series?.length
          ? block.series.map((series) => series.key)
          : [block.yKey ?? numericKeys[0]].filter(
              (key): key is string => key !== undefined
            );

    if (block.data.length && valueKeys.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["data"],
        message: "Chart data must contain at least one numeric series",
      });
    }

    for (const key of valueKeys) {
      if (!numericKeys.includes(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["data"],
          message: `Chart series "${key}" must contain finite numeric values`,
        });
      }
    }

    if (block.chartType === "pie" && block.nameKey && block.data.length) {
      if (
        !block.data.every(
          (row) => typeof row[block.nameKey!] === "string"
        )
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nameKey"],
          message: "Pie chart names must refer to string values",
        });
      }
    }

    if (block.series) {
      const keys = new Set<string>();
      for (const [index, series] of block.series.entries()) {
        if (keys.has(series.key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["series", index, "key"],
            message: "Chart series keys must be unique",
          });
        }
        keys.add(series.key);
      }
    }
  });

export const imageBlockSchema = z
  .object({
    type: z.literal("image"),
    url: safeUrl,
    alt: z.string().min(1).max(500),
    caption: z.string().max(1000).optional(),
  })
  .strict();

export const videoBlockSchema = z
  .object({
    type: z.literal("video"),
    url: safeUrl,
    title: z.string().max(500).optional(),
    poster: safeUrl.optional(),
  })
  .strict();

export const codeBlockSchema = z
  .object({
    type: z.literal("code"),
    code: z.string().max(MAX_TEXT),
    language: z.string().min(1).max(50),
    filename: z.string().max(255).optional(),
  })
  .strict();

export const mathBlockSchema = z
  .object({
    type: z.literal("math"),
    expression: z.string().min(1).max(5000),
    displayMode: z.boolean().optional(),
  })
  .strict();

export const jsonBlockSchema = z
  .object({
    type: z.literal("json"),
    data: jsonValue,
    title: z.string().max(500).optional(),
  })
  .strict();

export const genericDataBlockSchema = z
  .object({
    type: z.literal("generic"),
    data: jsonValue,
    title: z.string().max(200).optional(),
    sourceType: z.string().min(1).max(64).optional(),
    status: z.enum(["valid", "recovered", "unsupported", "invalid"]),
    diagnostics: z
      .array(
        z
          .object({
            code: z.string().min(1).max(100),
            message: z.string().min(1).max(500),
            path: z.array(z.string().max(200)).max(10).optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
  })
  .strict();

export const formBlockSchema = z
  .object({
    type: z.literal("form"),
    title: z.string().min(1).max(500),
    description: z.string().max(2000).optional(),
    fields: z.array(formFieldSchema).min(1).max(30),
    submitLabel: z.string().max(100).optional(),
    action: z.string().min(1).max(100).optional(),
  })
  .strict()
  .superRefine((block, ctx) => {
    const names = new Set<string>();
    for (const [index, field] of block.fields.entries()) {
      if (names.has(field.name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "name"],
          message: "Form field names must be unique",
        });
      }
      names.add(field.name);
    }

    const fieldsByName = new Map(
      block.fields.map((field) => [field.name, field] as const)
    );
    for (const [index, field] of block.fields.entries()) {
      if (!field.visibleWhen) continue;
      const source = fieldsByName.get(field.visibleWhen.field);
      if (!source) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "visibleWhen", "field"],
          message: "Conditional field references an unknown field",
        });
        continue;
      }
      if (source.visibleWhen) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "visibleWhen", "field"],
          message: "Condition source must always be visible",
        });
        continue;
      }
      const expectedType =
        source.fieldType === "number"
          ? "number"
          : source.fieldType === "checkbox"
            ? "boolean"
            : "string";
      if (typeof field.visibleWhen.equals !== expectedType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "visibleWhen", "equals"],
          message: "Condition value must match the source field type",
        });
      }
      if (
        source.fieldType === "select" &&
        typeof field.visibleWhen.equals === "string" &&
        !source.options.some(
          (option) => option.value === field.visibleWhen?.equals
        )
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "visibleWhen", "equals"],
          message: "Condition value must match a source select option",
        });
      }
    }
  });

export const actionButtonBlockSchema = z
  .object({
    type: z.literal("action_button"),
    action: z.string().min(1).max(100),
    label: z.string().min(1).max(200),
    input: jsonValue.optional(),
  })
  .strict();

export const pdfBlockSchema = z
  .object({
    type: z.literal("pdf"),
    url: safeUrl,
    title: z.string().max(500).optional(),
  })
  .strict();

const mapMarkerSchema = z
  .object({
    lat: latSchema,
    lng: lngSchema,
    label: z.string().min(1).max(200),
    description: z.string().max(1000).optional(),
  })
  .strict();

export const mapBlockSchema = z
  .object({
    type: z.literal("map"),
    center: z.object({ lat: latSchema, lng: lngSchema }).strict(),
    markers: z.array(mapMarkerSchema).max(50),
    zoom: z.number().int().min(1).max(18).optional(),
  })
  .strict();

export const toolResultBlockSchema = z
  .object({
    type: z.literal("tool_result"),
    toolName: z.string().min(1).max(200),
    status: z.enum(["success", "error", "pending"]),
    summary: z.string().max(2000).optional(),
    data: jsonValue.optional(),
  })
  .strict();

export const customBlockSchema = z
  .object({
    type: z.literal("custom"),
    component: customComponentNameSchema,
    props: z.record(jsonObjectKeySchema, jsonValue),
  })
  .strict()
  .superRefine((block, ctx) => {
    const propsSchema =
      block.component === "StatCard"
        ? statCardPropsSchema
        : block.component === "ProgressCard"
          ? progressCardPropsSchema
          : block.component === "InfoCard"
            ? infoCardPropsSchema
            : null;
    if (!propsSchema) return;

    const parsed = propsSchema.safeParse(block.props);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ["props", ...issue.path],
        });
      }
    }
  });

const childBlockSchema: z.ZodType<ContentBlock> = z.lazy(
  () => contentBlockSchema
);

export const layoutBlockSchema = z
  .object({
    type: z.literal("layout"),
    direction: z.enum(["row", "column"]),
    align: z.enum(["start", "center", "stretch"]).optional(),
    gap: gapSchema.optional(),
    title: z.string().max(200).optional(),
    children: z.array(childBlockSchema).max(MAX_CONTAINER_CHILDREN),
  })
  .strict();

export const cardBlockSchema = z
  .object({
    type: z.literal("card"),
    title: z.string().max(200).optional(),
    description: z.string().max(1000).optional(),
    variant: z.enum(["default", "muted", "outline"]).optional(),
    children: z.array(childBlockSchema).max(MAX_CONTAINER_CHILDREN),
  })
  .strict();

export const gridBlockSchema = z
  .object({
    type: z.literal("grid"),
    columns: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
    ]),
    gap: gapSchema.optional(),
    title: z.string().max(200).optional(),
    children: z.array(childBlockSchema).max(MAX_CONTAINER_CHILDREN),
  })
  .strict();

export type ParsedComposableBlock =
  | {
      block: Extract<ContentBlock, { type: "layout" }>;
      children: unknown[];
    }
  | {
      block: Extract<ContentBlock, { type: "grid" }>;
      children: unknown[];
    }
  | {
      block: Extract<ContentBlock, { type: "card" }>;
      children: unknown[];
    };

type ParseComposableBlockShellResult =
  | { success: true; data: ParsedComposableBlock }
  | { success: false; error: string };

function parseContainerChildren(children: unknown): {
  success: true;
  data: unknown[];
} | {
  success: false;
  error: string;
} {
  if (!Array.isArray(children)) {
    return {
      success: false,
      error: "Composable blocks must have a children array.",
    };
  }
  if (children.length > MAX_CONTAINER_CHILDREN) {
    return {
      success: false,
      error: "Composable block has too many children.",
    };
  }
  return { success: true, data: children };
}

function formatSchemaError(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join("; ");
}

function omitChildren(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return raw;
  }
  const block = { ...(raw as Record<string, unknown>) };
  delete block.children;
  return block;
}

/**
 * Validate a container's own fields without validating descendants.
 * The renderer validates each child independently to isolate bad siblings.
 */
export function parseComposableBlockShell(
  raw: unknown
): ParseComposableBlockShellResult | null {
  if (typeof raw !== "object" || raw === null) return null;

  const candidate = raw as { type?: unknown; children?: unknown };
  const children = parseContainerChildren(candidate.children);
  if (candidate.type === "layout") {
    if (!children.success) return children;
    const parsed = layoutBlockSchema
      .omit({ children: true })
      .safeParse(omitChildren(raw));
    if (!parsed.success) {
      return { success: false, error: formatSchemaError(parsed.error) };
    }
    return {
      success: true,
      data: {
        block: { ...parsed.data, children: [] },
        children: children.data,
      },
    };
  }
  if (candidate.type === "grid") {
    if (!children.success) return children;
    const parsed = gridBlockSchema
      .omit({ children: true })
      .safeParse(omitChildren(raw));
    if (!parsed.success) {
      return { success: false, error: formatSchemaError(parsed.error) };
    }
    return {
      success: true,
      data: {
        block: { ...parsed.data, children: [] },
        children: children.data,
      },
    };
  }
  if (candidate.type === "card") {
    if (!children.success) return children;
    const parsed = cardBlockSchema
      .omit({ children: true })
      .safeParse(omitChildren(raw));
    if (!parsed.success) {
      return { success: false, error: formatSchemaError(parsed.error) };
    }
    return {
      success: true,
      data: {
        block: { ...parsed.data, children: [] },
        children: children.data,
      },
    };
  }
  return null;
}

export const contentBlockSchema: z.ZodType<ContentBlock> = z.lazy(() =>
  z.discriminatedUnion("type", [
    textBlockSchema,
    tableBlockSchema,
    chartBlockSchema,
    imageBlockSchema,
    videoBlockSchema,
    codeBlockSchema,
    mathBlockSchema,
    jsonBlockSchema,
    genericDataBlockSchema,
    formBlockSchema,
    actionButtonBlockSchema,
    pdfBlockSchema,
    mapBlockSchema,
    toolResultBlockSchema,
    customBlockSchema,
    layoutBlockSchema,
    gridBlockSchema,
    cardBlockSchema,
  ])
) as z.ZodType<ContentBlock>;

export function getRawCompositionError(value: unknown): string | null {
  if (!Array.isArray(value)) return null;
  let nodeCount = 0;

  function visit(block: unknown, parentDepth: number): string | null {
    nodeCount += 1;
    if (nodeCount > MAX_COMPOSITION_NODES) {
      return "Composition tree exceeds maximum block count.";
    }
    if (typeof block !== "object" || block === null) return null;

    const candidate = block as { type?: unknown; children?: unknown };
    if (
      candidate.type !== "layout" &&
      candidate.type !== "grid" &&
      candidate.type !== "card"
    ) {
      return null;
    }

    const depth = parentDepth + 1;
    if (depth > MAX_COMPOSITION_DEPTH) {
      return "Composition nesting exceeds maximum depth.";
    }
    if (!Array.isArray(candidate.children)) return null;
    if (candidate.children.length > MAX_CONTAINER_CHILDREN) {
      return "Composable block has too many children.";
    }

    for (const child of candidate.children) {
      const error = visit(child, depth);
      if (error) return error;
    }
    return null;
  }

  for (const block of value) {
    const error = visit(block, 0);
    if (error) return error;
  }
  return null;
}

const contentBlocksArraySchema = z
  .array(contentBlockSchema)
  .max(100)
  .superRefine((blocks, ctx) => {
    const compositionError = validateCompositionTree(blocks);
    if (compositionError) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: compositionError,
      });
    }
  });

export const contentBlocksSchema = z.preprocess((value, ctx) => {
  const compositionError = getRawCompositionError(value);
  if (compositionError) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: compositionError,
    });
    return z.NEVER;
  }
  return value;
}, contentBlocksArraySchema);

export const generativeUIResponseSchema: z.ZodType<GenerativeUIResponse> = z
  .object({
    version: z.literal(1),
    blocks: contentBlocksSchema,
  })
  .strict() as z.ZodType<GenerativeUIResponse>;

export function parseContentBlock(raw: unknown): {
  success: true;
  data: z.infer<typeof contentBlockSchema>;
} | {
  success: false;
  error: string;
} {
  const compositionError = getRawCompositionError([raw]);
  if (compositionError) return { success: false, error: compositionError };

  const result = contentBlockSchema.safeParse(raw);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    error: result.error.issues.map((i) => i.message).join("; "),
  };
}

export function safeParseContentBlocks(raw: unknown): {
  success: true;
  data: z.infer<typeof contentBlockSchema>[];
} | {
  success: false;
  error: string;
} {
  const result = contentBlocksSchema.safeParse(raw);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    error: result.error.issues.map((issue) => issue.message).join("; "),
  };
}

export function parseContentBlocks(raw: unknown): ContentBlock[] {
  const parsed = safeParseContentBlocks(raw);
  if (!parsed.success) {
    throw new Error(`Invalid content blocks: ${parsed.error}`);
  }
  return parsed.data;
}

export function parseGenerativeUIResponse(raw: unknown): {
  success: true;
  data: GenerativeUIResponse;
} | {
  success: false;
  error: string;
} {
  const result = generativeUIResponseSchema.safeParse(raw);
  if (result.success) return { success: true, data: result.data };
  return {
    success: false,
    error: result.error.issues.map((issue) => issue.message).join("; "),
  };
}

export function parseGenerativeUIResponseEnvelope(raw: unknown): {
  success: true;
  data: { version: 1; blocks: unknown[] };
} | {
  success: false;
  error: string;
} {
  const result = z
    .object({
      version: z.literal(1),
      blocks: z.array(z.unknown()).max(100),
    })
    .strict()
    .safeParse(raw);
  if (!result.success) {
    return {
      success: false,
      error: result.error.issues.map((issue) => issue.message).join("; "),
    };
  }

  return { success: true, data: result.data };
}

export const MAX_JSON_DEPTH_EXPORT = MAX_JSON_DEPTH;
