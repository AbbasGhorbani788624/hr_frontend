export {
  createRegistry,
  defaultRegistry,
  describeRegistryForPrompt,
  extendRegistry,
  CUSTOM_COMPONENT_NAME_PATTERN,
  CUSTOM_COMPONENT_NAME_MAX,
} from "./create-registry";
export {
  defaultCustomComponents,
  infoCardPropsSchema,
  progressCardPropsSchema,
  statCardPropsSchema,
} from "./default-registry";
export {
  ComponentRegistryProvider,
  useComponentRegistry,
} from "./component-registry-context";
export {
  BlockRendererRegistryProvider,
  createBlockRendererRegistry,
  defineBlockRenderer,
  useBlockRendererRegistry,
} from "./block-renderer-registry";
export type {
  BlockRenderer,
  BlockRendererRegistry,
} from "./block-renderer-registry";
export { defaultBlockRendererRegistry } from "./default-block-renderers";
export { hasUnsafeProps } from "./unsafe-props";
export {
  defineCustomComponent,
  RegistryError,
  type ComponentRegistryInput,
  type CreateRegistryOptions,
  type CustomComponentDefinition,
  type GuiComponentRegistry,
  type JsonProps,
} from "./types";
