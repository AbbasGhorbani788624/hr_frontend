import { Component, type ErrorInfo, type ReactNode } from "react";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";

type Props = {
  blockType: string;
  raw: unknown;
  children: ReactNode;
};

type State = {
  error: Error | null;
};

export class BlockRenderErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return {
      error:
        error instanceof Error
          ? error
          : new Error("This content block could not be rendered."),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error("[generative-ui] Block renderer failed.", {
        blockType: this.props.blockType,
        errorName: error.name,
        componentStack: info.componentStack,
      });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <UnsupportedContentRenderer
          message={`نمایش بلوک ${this.props.blockType} ممکن نشد.`}
          details={this.state.error.message}
          raw={this.props.raw}
        />
      );
    }

    return this.props.children;
  }
}
