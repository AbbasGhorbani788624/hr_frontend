import type { ComponentType } from "react";
import type { z } from "zod";
import type { JsonValue } from "../types/content";

/** JSON-safe props only — no functions, classes, or runtime objects. */
export type JsonProps = { readonly [key: string]: JsonValue | undefined };

export type CustomComponentDefinition<P extends object = JsonProps> = {
  readonly component: ComponentType<P>;
  readonly schema: z.ZodType<P>;
  /** Explain the component and the props the model may provide. */
  readonly description?: string;
};

export type ComponentRegistryInput = {
  readonly [name: string]: CustomComponentDefinition;
};

/** Widen a typed definition so it can live in a heterogeneous registry. */
export function defineCustomComponent<P extends object>(
  definition: CustomComponentDefinition<P>
): CustomComponentDefinition {
  return definition as unknown as CustomComponentDefinition;
}

export type GuiComponentRegistry = {
  readonly names: readonly string[];
  has(name: string): boolean;
  get(name: string): CustomComponentDefinition | undefined;
};

export type CreateRegistryOptions = {
  /** When true (default), start from StatCard, ProgressCard, and InfoCard. */
  includeDefaults?: boolean;
  /** How to handle a name that already exists. Default: throw. */
  onDuplicate?: "throw" | "override";
};

export class RegistryError extends Error {
  readonly name = "RegistryError";
}
