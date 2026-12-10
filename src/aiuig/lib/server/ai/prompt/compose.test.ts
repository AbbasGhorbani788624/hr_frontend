import { describe, expect, it } from "vitest";
import { createRegistry } from "@/core/registry/create-registry";
import { defineCustomComponent } from "@/core/registry/types";
import { z } from "zod";
import {
  composeSystemPrompt,
  getPromptCapabilities,
} from "@/core/prompt";

function CustomerCard() {
  return null;
}

describe("composeSystemPrompt", () => {
  it("composes the shared protocol with host domain and block instructions", () => {
    const prompt = composeSystemPrompt({
      domainInstructions: "Assist with customer and order workflows.",
      blockDocumentation: "CustomerCard highlights account health.",
      outputRequirements: "Keep customer summaries under 100 words.",
      customInstructions: "Ask before suggesting irreversible operations.",
    });

    expect(prompt).toContain("Supported block types and fields:");
    expect(prompt).toContain("Maximum nesting depth is 4");
    expect(prompt).toContain("Assist with customer and order workflows.");
    expect(prompt).toContain("CustomerCard highlights account health.");
    expect(prompt).toContain("Keep customer summaries under 100 words.");
    expect(prompt).toContain("Ask before suggesting irreversible operations.");
  });

  it("documents only custom components in the supplied registry", () => {
    const components = createRegistry(
      {
        CustomerCard: defineCustomComponent({
          component: CustomerCard,
          schema: z.object({ customerId: z.string() }),
          description: "Summarize one registered customer.",
        }),
      },
      { includeDefaults: false }
    );
    const prompt = composeSystemPrompt(
      {},
      getPromptCapabilities(components)
    );

    expect(prompt).toContain(
      "- CustomerCard: Summarize one registered customer."
    );
    expect(prompt).not.toContain("StatCard");
    expect(prompt).toContain("No actions or tools can be executed by the host.");
  });

  it("includes the shared defaults when optional prompt sections are absent", () => {
    const prompt = composeSystemPrompt({}, { components: [] });

    expect(prompt).toContain("responds with structured UI content");
    expect(prompt).toContain("configured structured-output mechanism");
    expect(prompt).not.toContain("submit_content_blocks");
    expect(prompt).toContain("No custom components are registered");
    expect(prompt).toContain("No actions or tools can be executed by the host.");
    expect(prompt).not.toContain("undefined");
  });
});
