/**
 * Server-safe Generative UI schema and types.
 * Do not re-export renderer components from this entry.
 */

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
  statCardPropsSchema,
  progressCardPropsSchema,
  infoCardPropsSchema,
  jsonObjectKeySchema,
  jsonValueSchema,
  CUSTOM_COMPONENT_NAME_PATTERN,
  CUSTOM_COMPONENT_NAME_MAX,
  MAX_JSON_DEPTH_EXPORT,
} from "./content.schema";
export {
  MAX_COMPOSITION_DEPTH,
  MAX_CONTAINER_CHILDREN,
  MAX_COMPOSITION_NODES,
  validateCompositionTree,
} from "./composition-limits";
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
} from "../types/content";
export type { ParsedComposableBlock } from "./content.schema";
export { isSafeHttpUrl } from "../utils/validate-url";
export { blocksToPlainText } from "../utils/format-content";
