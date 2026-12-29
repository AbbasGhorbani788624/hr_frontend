import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, vi } from "vitest";

vi.mock("react-multi-date-picker", () => ({
  default: function MockDatePicker(props: {
    value?: unknown;
    onChange?: (value: unknown) => void;
    render?: (
      displayValue: string,
      openCalendar: () => void,
    ) => ReturnType<typeof createElement>;
  }) {
    if (props.render) {
      return props.render("", () => {});
    }
    return createElement("input", {
      "data-testid": "mock-date-picker",
      value: String(props.value ?? ""),
      onChange: (event: { currentTarget: { value: string } }) =>
        props.onChange?.(event.currentTarget.value),
    });
  },
}));

vi.mock("react-multi-date-picker/plugins/time_picker", () => ({
  default: () => null,
}));

afterEach(() => {
  cleanup();
});

Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
  configurable: true,
  value: vi.fn(),
});