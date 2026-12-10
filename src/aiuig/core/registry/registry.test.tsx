import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { AIResponseRenderer } from "@/core";
import {
  createRegistry,
  defaultRegistry,
  describeRegistryForPrompt,
  extendRegistry,
  RegistryError,
} from "./create-registry";
import { CustomComponentRenderer } from "../renderer/CustomComponentRenderer";
import { ComponentRegistryProvider } from "./component-registry-context";
import { hasUnsafeProps } from "./unsafe-props";
import { defineCustomComponent } from "./types";
import { contentBlockSchema } from "../schema/content.schema";

/**
 * Host-application example: a CRM registers its own cards.
 * Core is not modified — only createRegistry + AIResponseRenderer.registry.
 */
const customerCardSchema = z.object({
  name: z.string(),
  company: z.string(),
  status: z.enum(["active", "churned"]),
});

function CustomerCard({
  name,
  company,
  status,
}: z.infer<typeof customerCardSchema>) {
  return (
    <article>
      <h3>{name}</h3>
      <p>{company}</p>
      <p>{status}</p>
    </article>
  );
}

const employeeCardSchema = z.object({
  name: z.string(),
  role: z.string(),
  department: z.string(),
});

function EmployeeCard({
  name,
  role,
  department,
}: z.infer<typeof employeeCardSchema>) {
  return (
    <article>
      <h3>{name}</h3>
      <p>{role}</p>
      <p>{department}</p>
    </article>
  );
}

const crmRegistry = createRegistry({
  CustomerCard: defineCustomComponent({
    component: CustomerCard,
    schema: customerCardSchema,
  }),
  EmployeeCard: defineCustomComponent({
    component: EmployeeCard,
    schema: employeeCardSchema,
  }),
});

describe("component registry", () => {
  afterEach(() => cleanup());

  it("includes the default StatCard, ProgressCard, and InfoCard entries", () => {
    expect(defaultRegistry.names).toEqual([
      "StatCard",
      "ProgressCard",
      "InfoCard",
    ]);
    expect(describeRegistryForPrompt()).toBe(
      "StatCard, ProgressCard, InfoCard"
    );
  });

  it("renders default components without host configuration", () => {
    render(
      <AIResponseRenderer
        blocks={[
          {
            type: "custom",
            component: "StatCard",
            props: { label: "Users", value: 42 },
          },
          {
            type: "custom",
            component: "ProgressCard",
            props: { title: "Rollout", value: 40, max: 100 },
          },
          {
            type: "custom",
            component: "InfoCard",
            props: { title: "Note", body: "Safe by default" },
          },
        ]}
      />
    );
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Rollout")).toBeInTheDocument();
    expect(screen.getByText("Note")).toBeInTheDocument();
  });

  it("lets a host extend the default registry with CRM components", () => {
    render(
      <AIResponseRenderer
        registry={crmRegistry}
        blocks={[
          {
            type: "custom",
            component: "CustomerCard",
            props: {
              name: "Ada Lovelace",
              company: "Analytical Engines",
              status: "active",
            },
          },
          {
            type: "custom",
            component: "EmployeeCard",
            props: {
              name: "Grace Hopper",
              role: "Rear Admiral",
              department: "Navy",
            },
          },
          {
            type: "custom",
            component: "StatCard",
            props: { label: "Accounts", value: 12 },
          },
        ]}
      />
    );
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Analytical Engines")).toBeInTheDocument();
    expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.getByText("Accounts")).toBeInTheDocument();
  });

  it("supports a custom-only registry when includeDefaults is false", () => {
    const customOnly = createRegistry(
      {
        CustomerCard: defineCustomComponent({
          component: CustomerCard,
          schema: customerCardSchema,
        }),
      },
      { includeDefaults: false }
    );
    expect(customOnly.has("StatCard")).toBe(false);
    expect(customOnly.has("CustomerCard")).toBe(true);

    render(
      <AIResponseRenderer
        registry={customOnly}
        blocks={[
          {
            type: "custom",
            component: "StatCard",
            props: { label: "Users", value: 1 },
          },
          {
            type: "custom",
            component: "CustomerCard",
            props: {
              name: "Alan Turing",
              company: "Bletchley",
              status: "active",
            },
          },
        ]}
      />
    );
    expect(screen.getByText("Unknown custom component")).toBeInTheDocument();
    expect(screen.getByText("Alan Turing")).toBeInTheDocument();
  });

  it("extendRegistry adds names and rejects duplicates", () => {
    const extended = extendRegistry(defaultRegistry, {
      CustomerCard: defineCustomComponent({
        component: CustomerCard,
        schema: customerCardSchema,
      }),
    });
    expect(extended.has("StatCard")).toBe(true);
    expect(extended.has("CustomerCard")).toBe(true);
    expect(() =>
      extendRegistry(extended, {
        StatCard: defineCustomComponent({
          component: CustomerCard,
          schema: customerCardSchema,
        }),
      })
    ).toThrowError(RegistryError);
  });

  it("throws on duplicate names when extending via createRegistry", () => {
    expect(() =>
      createRegistry({
        StatCard: defineCustomComponent({
          component: CustomerCard,
          schema: customerCardSchema,
        }),
      })
    ).toThrow(/Duplicate component registration: StatCard/);
  });

  it("rejects invalid component configuration", () => {
    expect(() =>
      createRegistry({
        BadName: {
          component: "not-a-component" as unknown as () => null,
          schema: customerCardSchema,
        },
      })
    ).toThrow(/must be a React component function/);

    expect(() =>
      createRegistry({
        AlsoBad: {
          component: CustomerCard,
          schema: { parse() { return {}; } },
        } as never,
      })
    ).toThrow(/must provide a Zod props schema/);

    expect(() =>
      createRegistry({
        "not valid": defineCustomComponent({
          component: CustomerCard,
          schema: customerCardSchema,
        }),
      })
    ).toThrow(/Invalid component name/);
  });

  it("falls back for unknown component names", () => {
    render(
      <CustomComponentRenderer
        block={{
          type: "custom",
          component: "NotARealComponent",
          props: {},
        }}
      />
    );
    expect(screen.getByText("Unknown custom component")).toBeInTheDocument();
  });

  it("falls back for invalid props even when the name is registered", () => {
    render(
      <AIResponseRenderer
        registry={crmRegistry}
        blocks={[
          {
            type: "custom",
            component: "CustomerCard",
            props: { name: "Ada" },
          },
        ]}
      />
    );
    expect(
      screen.getByText(/Invalid props for CustomerCard/i)
    ).toBeInTheDocument();
  });

  it("renders nested custom components inside layout, grid, and card", () => {
    const nested = {
      type: "layout",
      direction: "column",
      title: "CRM",
      children: [
        {
          type: "grid",
          columns: 2,
          children: [
            {
              type: "card",
              title: "Customer",
              children: [
                {
                  type: "custom",
                  component: "CustomerCard",
                  props: {
                    name: "Nested Ada",
                    company: "AE",
                    status: "active",
                  },
                },
              ],
            },
            {
              type: "custom",
              component: "EmployeeCard",
              props: {
                name: "Nested Grace",
                role: "Engineer",
                department: "R&D",
              },
            },
          ],
        },
      ],
    };
    expect(contentBlockSchema.safeParse(nested).success).toBe(true);
    render(<AIResponseRenderer registry={crmRegistry} blocks={[nested]} />);
    expect(screen.getByText("CRM")).toBeInTheDocument();
    expect(screen.getByText("Customer")).toBeInTheDocument();
    expect(screen.getByText("Nested Ada")).toBeInTheDocument();
    expect(screen.getByText("Nested Grace")).toBeInTheDocument();
  });

  it("does not execute model-supplied functions or event handlers", () => {
    const looseSchema = z.object({ title: z.string() }).passthrough();
    function LooseCard(props: { title: string; onClick?: () => void }) {
      return (
        <button type="button" onClick={props.onClick}>
          {props.title}
        </button>
      );
    }
    const registry = createRegistry(
      {
        LooseCard: defineCustomComponent({
          component: LooseCard,
          schema: looseSchema,
        }),
      },
      { includeDefaults: false }
    );

    const schemaResult = contentBlockSchema.safeParse({
      type: "custom",
      component: "LooseCard",
      props: { title: "Click", onClick: () => undefined },
    });
    expect(schemaResult.success).toBe(false);

    render(
      <ComponentRegistryProvider registry={registry}>
        <CustomComponentRenderer
          block={
            {
              type: "custom",
              component: "LooseCard",
              props: {
                title: "Click",
                onClick: () => {
                  throw new Error("should not run");
                },
              },
            } as never
          }
        />
      </ComponentRegistryProvider>
    );
    expect(screen.getByText(/Invalid props for LooseCard/i)).toBeInTheDocument();
  });

  it("treats functions and runtime objects as unsafe props", () => {
    expect(hasUnsafeProps({ onClick: () => undefined })).toBe(true);
    expect(hasUnsafeProps(new Date())).toBe(true);
    expect(hasUnsafeProps({ label: "Users", value: 1 })).toBe(false);
  });
});
