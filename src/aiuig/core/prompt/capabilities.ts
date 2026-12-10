import type { GuiComponentRegistry } from "../registry/types";
import type { PromptCapability, PromptCapabilities } from "./compose";

export function getPromptCapabilities(
  components: GuiComponentRegistry
): PromptCapabilities {
  const componentEntries: PromptCapability[] = components.names.map((name) => ({
    name,
    description: components.get(name)?.description,
  }));

  return { components: componentEntries };
}
