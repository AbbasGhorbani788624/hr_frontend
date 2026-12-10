import {
  DEFAULT_BASE_INSTRUCTIONS,
  GENERATIVE_UI_PROTOCOL,
} from "./generative-ui-protocol";

export type PromptConfig = {
  /** Replaces only the default assistant role; the shared UI protocol remains. */
  baseInstructions?: string;
  /** Host-specific domain guidance appended to the shared protocol. */
  domainInstructions?: string;
  /** Additional documentation for host-specific blocks or conventions. */
  blockDocumentation?: string;
  /** Additional host-specific requirements for the generated block output. */
  outputRequirements?: string;
  /** Other host-supplied instructions. */
  customInstructions?: string;
};

export type PromptCapability = {
  name: string;
  description?: string;
};

export type PromptCapabilities = {
  components?: readonly PromptCapability[];
};

function capabilitySection(
  heading: string,
  noneAvailable: string,
  capabilities: readonly PromptCapability[] | undefined
): string {
  const entries = capabilities ?? [];
  if (entries.length === 0) return `${heading}\n- ${noneAvailable}`;

  const rows = entries.map(({ name, description }) => {
    const detail = description?.replace(/\s+/g, " ").trim().slice(0, 300);
    return detail ? `- ${name}: ${detail}` : `- ${name}`;
  });
  return `${heading}\n${rows.join("\n")}`;
}

export function composeSystemPrompt(
  config: PromptConfig = {},
  capabilities: PromptCapabilities = {}
): string {
  const sections = [
    config.baseInstructions ?? DEFAULT_BASE_INSTRUCTIONS,
    GENERATIVE_UI_PROTOCOL,
    capabilitySection(
      "Registered custom components (descriptions document their props):",
      "No custom components are registered; do not emit custom blocks.",
      capabilities.components
    ),
    config.blockDocumentation,
    config.domainInstructions,
    config.outputRequirements,
    config.customInstructions,
  ];

  return sections
    .map((section) => section?.trim())
    .filter((section): section is string => Boolean(section))
    .join("\n\n");
}
