import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { AIResponseRenderer } from "@/core";
import { GenerativeUIProvider } from "./GenerativeUIProvider";
import { defaultDarkColors, defaultLightColors } from "./default-theme";
import { GUI_CSS_VARS, themeToCssVars } from "./css-variables";
import { resolveTheme } from "./resolve-theme";

const cssPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "generative-ui.css"
);

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
});

describe("resolveTheme", () => {
  it("preserves default light tokens", () => {
    const theme = resolveTheme(undefined, "light");
    expect(theme.colors.background).toBe(defaultLightColors.background);
    expect(theme.colors.primary).toBe(defaultLightColors.primary);
    expect(theme.radius.card).toBe("0.75rem");
  });

  it("preserves default dark tokens", () => {
    const theme = resolveTheme(undefined, "dark");
    expect(theme.colors.background).toBe(defaultDarkColors.background);
    expect(theme.colors.foreground).toBe(defaultDarkColors.foreground);
  });

  it("fills in missing optional tokens from the default theme", () => {
    const theme = resolveTheme(
      { light: { primary: "rgb(255, 0, 0)" } },
      "light"
    );
    expect(theme.colors.primary).toBe("rgb(255, 0, 0)");
    expect(theme.colors.foreground).toBe(defaultLightColors.foreground);
    expect(theme.colors.border).toBe(defaultLightColors.border);
  });
});

describe("themeToCssVars", () => {
  it("emits the namespaced CSS variable set", () => {
    const vars = themeToCssVars(resolveTheme(undefined, "light")) as Record<
      string,
      string
    >;
    for (const name of GUI_CSS_VARS) {
      expect(vars[name]).toBeTruthy();
    }
    expect(vars["--gui-primary"]).toBe(defaultLightColors.primary);
  });
});

describe("GenerativeUIProvider", () => {
  it("applies default theme variables and light mode", () => {
    render(
      <GenerativeUIProvider mode="light">
        <span>themed</span>
      </GenerativeUIProvider>
    );
    const root = document.querySelector(".gui-root") as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.getAttribute("data-gui-mode")).toBe("light");
    expect(root.style.getPropertyValue("--gui-foreground")).toBe(
      defaultLightColors.foreground
    );
  });

  it("applies a custom theme", () => {
    render(
      <GenerativeUIProvider
        mode="light"
        theme={{ light: { primary: "rgb(1, 2, 3)" } }}
      >
        <span>custom</span>
      </GenerativeUIProvider>
    );
    const root = document.querySelector(".gui-root") as HTMLElement;
    expect(root.style.getPropertyValue("--gui-primary")).toBe("rgb(1, 2, 3)");
    expect(root.style.getPropertyValue("--gui-surface")).toBe(
      defaultLightColors.surface
    );
  });

  it("switches between light and dark", () => {
    const { rerender } = render(
      <GenerativeUIProvider mode="light">
        <span>mode</span>
      </GenerativeUIProvider>
    );
    let root = document.querySelector(".gui-root") as HTMLElement;
    expect(root.getAttribute("data-gui-mode")).toBe("light");

    rerender(
      <GenerativeUIProvider mode="dark">
        <span>mode</span>
      </GenerativeUIProvider>
    );
    root = document.querySelector(".gui-root") as HTMLElement;
    expect(root.getAttribute("data-gui-mode")).toBe("dark");
    expect(root.style.getPropertyValue("--gui-background")).toBe(
      defaultDarkColors.background
    );
  });

  it("inherits dark mode from the host document", () => {
    document.documentElement.classList.add("dark");
    render(
      <GenerativeUIProvider mode="inherit">
        <span>inherit</span>
      </GenerativeUIProvider>
    );
    const root = document.querySelector(".gui-root") as HTMLElement;
    expect(root.getAttribute("data-gui-mode")).toBe("dark");
  });
});

describe("renderer theming", () => {
  it("wraps AIResponseRenderer in the theme root", async () => {
    render(
      <AIResponseRenderer
        blocks={[{ type: "text", content: "Themed text" }]}
        mode="light"
      />
    );
    expect(document.querySelector(".gui-root")).toBeTruthy();
    expect(
      await screen.findByText("Themed text", {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(document.querySelector(".gui-prose")).toBeTruthy();
  });

  it("propagates custom tokens to the renderer root", async () => {
    render(
      <AIResponseRenderer
        mode="light"
        theme={{ light: { primary: "rgb(10, 20, 30)" } }}
        blocks={[{ type: "text", content: "Token child" }]}
      />
    );
    await screen.findByText("Token child", {}, { timeout: 10_000 });
    const root = document.querySelector(".gui-root") as HTMLElement;
    expect(root.style.getPropertyValue("--gui-primary")).toBe("rgb(10, 20, 30)");
  });
});

describe("host style isolation", () => {
  it("does not use global element or unprefixed resets", () => {
    const css = readFileSync(cssPath, "utf8");
    expect(css).not.toMatch(/^\s*html\b/m);
    expect(css).not.toMatch(/^\s*body\b/m);
    expect(css).not.toMatch(/^\s*\*\s*\{/m);
    expect(css).toContain(".gui-root");
    expect(css).toContain("--gui-");
  });
});
