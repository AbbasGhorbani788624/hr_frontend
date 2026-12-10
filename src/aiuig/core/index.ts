"use client";

/**
 * Generative UI Core — public renderer API.
 *
 * Client/host UI should import from this module:
 *   import { AIResponseRenderer } from "@/core";
 *
 * Server modules must import schemas and types from "@/core/schema"
 * so they do not pull client-only renderers into the server bundle.
 */

export { AIResponseRenderer } from "./renderer/AIResponseRenderer";
export {
  RenderContentBlock,
  renderRawContentBlock,
  renderContentBlockChildren,
} from "./registry/RenderContentBlock";
export type { RenderContentBlockProps } from "./registry/RenderContentBlock";

export {
  contentBlockSchema,
  contentBlocksSchema,
  generativeUIResponseSchema,
  parseContentBlock,
  parseContentBlocks,
  safeParseContentBlocks,
  parseGenerativeUIResponse,
  parseGenerativeUIResponseEnvelope,
  parseComposableBlockShell,
  textBlockSchema,
  cardBlockSchema,
  tableBlockSchema,
  chartBlockSchema,
  layoutBlockSchema,
  gridBlockSchema,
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
  tableColumnSchema,
  chartSeriesSchema,
  formFieldSchema,
  customComponentNameSchema,
  MAX_JSON_DEPTH_EXPORT,
} from "./schema/content.schema";
export {
  MAX_COMPOSITION_DEPTH,
  MAX_CONTAINER_CHILDREN,
  MAX_COMPOSITION_NODES,
  validateCompositionTree,
} from "./schema/composition-limits";

export type {
  ContentBlock,
  GenericDataBlock,
  RenderableBlockStatus,
  RenderableBlockDiagnostic,
  TableColumn,
  ChartSeries,
  FormField,
  CustomComponentName,
  JsonValue,
  GenerativeUIResponse,
  TextBlock,
  CardBlock,
  TableBlock,
  ChartBlock,
  LayoutBlock,
  GridBlock,
} from "./types/content";
export type { ParsedComposableBlock } from "./schema/content.schema";

export { isSafeHttpUrl } from "./utils/validate-url";
export { blocksToPlainText } from "./utils/format-content";

export type {
  FormSubmission,
  FormSubmissionHandler,
  FormHostContext,
} from "./forms/types";

export {
  GenerativeUIProvider,
  defaultTheme,
  defaultDarkColors,
  defaultLightColors,
  resolveTheme,
  themeToCssVars,
  GUI_CSS_VARS,
} from "./theme";
export type {
  ColorMode,
  ThemeMode,
  ThemeColors,
  GenerativeUITheme,
  GenerativeUIThemeConfig,
} from "./theme";

export {
  createRegistry,
  defaultRegistry,
  defaultCustomComponents,
  defineCustomComponent,
  describeRegistryForPrompt,
  extendRegistry,
  ComponentRegistryProvider,
  useComponentRegistry,
  RegistryError,
  CUSTOM_COMPONENT_NAME_PATTERN,
  CUSTOM_COMPONENT_NAME_MAX,
  statCardPropsSchema,
  progressCardPropsSchema,
  infoCardPropsSchema,
} from "./registry";
export {
  createBlockRendererRegistry,
  defineBlockRenderer,
  defaultBlockRendererRegistry,
} from "./registry";
export type {
  ComponentRegistryInput,
  CreateRegistryOptions,
  CustomComponentDefinition,
  GuiComponentRegistry,
  JsonProps,
} from "./registry";
export type {
  BlockRenderer,
  BlockRendererRegistry,
} from "./registry";
