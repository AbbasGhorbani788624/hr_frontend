import { customComponentNameSchema } from "../schema/content.schema";
import { defaultCustomComponents } from "./default-registry";
import {
  RegistryError,
  type ComponentRegistryInput,
  type CreateRegistryOptions,
  type CustomComponentDefinition,
  type GuiComponentRegistry,
} from "./types";

export { RegistryError };

export {
  CUSTOM_COMPONENT_NAME_MAX,
  CUSTOM_COMPONENT_NAME_PATTERN,
} from "../schema/content.schema";

function isZodSchema(
  value: unknown
): value is CustomComponentDefinition["schema"] {
  return (
    typeof value === "object" &&
    value !== null &&
    "safeParse" in value &&
    typeof (value as { safeParse: unknown }).safeParse === "function"
  );
}

function assertDefinition(
  name: string,
  definition: CustomComponentDefinition
): void {
  if (!customComponentNameSchema.safeParse(name).success) {
    throw new RegistryError(
      `Invalid component name "${name}". Use a letter followed by letters, digits, or underscores (max 100).`
    );
  }
  if (typeof definition.component !== "function") {
    throw new RegistryError(
      `Component "${name}" must be a React component function.`
    );
  }
  if (!isZodSchema(definition.schema)) {
    throw new RegistryError(
      `Component "${name}" must provide a Zod props schema.`
    );
  }
}

/**
 * Build a component registry for Generative UI custom blocks.
 *
 * Defaults (StatCard, ProgressCard, InfoCard) are included unless
 * `includeDefaults: false`. Do not spread `defaultCustomComponents` unless
 * you also pass `{ includeDefaults: false }` — that would duplicate names.
 *
 * @example Host CRM — extend defaults
 * const registry = createRegistry({
 *   CustomerCard: defineCustomComponent({
 *     component: CustomerCard,
 *     schema: customerCardSchema,
 *   }),
 *   EmployeeCard: defineCustomComponent({
 *     component: EmployeeCard,
 *     schema: employeeCardSchema,
 *   }),
 * });
 * <AIResponseRenderer registry={registry} blocks={blocks} />
 *
 * @example Custom-only (no StatCard / ProgressCard / InfoCard)
 * const registry = createRegistry(
 *   { EmployeeCard: defineCustomComponent({ component: EmployeeCard, schema: employeeCardSchema }) },
 *   { includeDefaults: false }
 * );
 */
export function createRegistry(
  definitions: ComponentRegistryInput = {},
  options: CreateRegistryOptions = {}
): GuiComponentRegistry {
  const includeDefaults = options.includeDefaults ?? true;
  const onDuplicate = options.onDuplicate ?? "throw";
  const map = new Map<string, CustomComponentDefinition>();

  if (includeDefaults) {
    for (const [name, definition] of Object.entries(defaultCustomComponents)) {
      map.set(name, definition);
    }
  }

  for (const [name, definition] of Object.entries(definitions)) {
    assertDefinition(name, definition);
    if (map.has(name) && onDuplicate === "throw") {
      throw new RegistryError(`Duplicate component registration: ${name}`);
    }
    map.set(name, definition);
  }

  const names = Object.freeze([...map.keys()]);

  return Object.freeze({
    names,
    has(name: string) {
      return map.has(name);
    },
    get(name: string) {
      return map.get(name);
    },
  });
}

export const defaultRegistry = createRegistry();

/** Merge extra definitions onto a registry. Duplicate names throw. */
export function extendRegistry(
  base: GuiComponentRegistry,
  extra: ComponentRegistryInput
): GuiComponentRegistry {
  const merged: Record<string, CustomComponentDefinition> = {};
  for (const name of base.names) {
    const definition = base.get(name);
    if (definition) merged[name] = definition;
  }
  for (const [name, definition] of Object.entries(extra)) {
    if (Object.hasOwn(merged, name)) {
      throw new RegistryError(`Duplicate component registration: ${name}`);
    }
    merged[name] = definition;
  }
  return createRegistry(merged, { includeDefaults: false });
}

export function describeRegistryForPrompt(
  registry: GuiComponentRegistry = defaultRegistry
): string {
  return registry.names.join(", ");
}
