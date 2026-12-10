import type { z } from "zod";
import type {
  chartSeriesSchema,
  customComponentNameSchema,
  formFieldSchema,
  tableColumnSchema,
} from "../schema/content.schema";

export type TableColumn = z.infer<typeof tableColumnSchema>;
export type ChartSeries = z.infer<typeof chartSeriesSchema>;
export type FormField = z.infer<typeof formFieldSchema>;
export type CustomComponentName = z.infer<typeof customComponentNameSchema>;

/** JSON-safe values aligned with content.schema jsonValue */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type RenderableBlockStatus =
  | "valid"
  | "recovered"
  | "unsupported"
  | "invalid";

export type RenderableBlockDiagnostic = {
  code: string;
  message: string;
  path?: string[];
};

export type GenericDataBlock = {
  type: "generic";
  data: JsonValue;
  status: RenderableBlockStatus;
  title?: string;
  sourceType?: string;
  diagnostics?: RenderableBlockDiagnostic[];
};

type ComposableGap = "sm" | "md" | "lg";

export type ContentBlock =
  | GenericDataBlock
  | { type: "text"; content: string }
  | {
      type: "table";
      title?: string;
      columns: TableColumn[];
      rows: Record<string, JsonValue>[];
    }
  | {
      type: "chart";
      chartType: "bar" | "line" | "area" | "pie";
      title?: string;
      description?: string;
      data: Record<string, JsonValue>[];
      xKey?: string;
      yKey?: string;
      nameKey?: string;
      valueKey?: string;
      series?: ChartSeries[];
    }
  | { type: "image"; url: string; alt: string; caption?: string }
  | { type: "video"; url: string; title?: string; poster?: string }
  | {
      type: "code";
      code: string;
      language: string;
      filename?: string;
    }
  | { type: "math"; expression: string; displayMode?: boolean }
  | { type: "json"; data: JsonValue; title?: string }
  | {
      type: "form";
      title: string;
      description?: string;
      fields: FormField[];
      submitLabel?: string;
      action?: string;
    }
  | {
      type: "action_button";
      action: string;
      label: string;
      input?: JsonValue;
    }
  | { type: "pdf"; url: string; title?: string }
  | {
      type: "map";
      center: { lat: number; lng: number };
      markers: Array<{
        lat: number;
        lng: number;
        label: string;
        description?: string;
      }>;
      zoom?: number;
    }
  | {
      type: "tool_result";
      toolName: string;
      status: "success" | "error" | "pending";
      summary?: string;
      data?: JsonValue;
    }
  | {
      type: "custom";
      component: CustomComponentName;
      props: Record<string, JsonValue>;
    }
  | {
      type: "layout";
      direction: "row" | "column";
      align?: "start" | "center" | "stretch";
      gap?: ComposableGap;
      title?: string;
      children: ContentBlock[];
    }
  | {
      type: "grid";
      columns: 1 | 2 | 3 | 4;
      gap?: ComposableGap;
      title?: string;
      children: ContentBlock[];
    }
  | {
      type: "card";
      title?: string;
      description?: string;
      variant?: "default" | "muted" | "outline";
      children: ContentBlock[];
    };

export type GenerativeUIResponse = {
  version: 1;
  blocks: ContentBlock[];
};

export type TextBlock = Extract<ContentBlock, { type: "text" }>;
export type CardBlock = Extract<ContentBlock, { type: "card" }>;
export type TableBlock = Extract<ContentBlock, { type: "table" }>;
export type ChartBlock = Extract<ContentBlock, { type: "chart" }>;
export type LayoutBlock = Extract<ContentBlock, { type: "layout" }>;
export type GridBlock = Extract<ContentBlock, { type: "grid" }>;
