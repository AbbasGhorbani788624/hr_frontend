import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WelcomeScreen } from "./WelcomeScreen";

describe("WelcomeScreen", () => {
  it("offers a neutral starting point without output-format suggestions", () => {
    render(<WelcomeScreen />);

    expect(
      screen.getByRole("heading", { name: "چطور می‌تونم کمکت کنم؟" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/Markdown explanation|Sales chart|Data table/)).toBeNull();
  });
});
