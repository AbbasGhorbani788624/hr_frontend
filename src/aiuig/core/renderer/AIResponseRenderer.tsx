"use client";

import { Fragment } from "react";
import {
  createRenderBudget,
  renderRawContentBlock,
} from "../registry/RenderContentBlock";
import {
  BlockRendererRegistryProvider,
  type BlockRendererRegistry,
} from "../registry/block-renderer-registry";
import { defaultBlockRendererRegistry } from "../registry/default-block-renderers";
import type { GuiComponentRegistry } from "../registry/types";
import type {
  FormHostContext,
} from "../forms/types";
import { GenerativeUIProvider } from "../theme/GenerativeUIProvider";
import type { GenerativeUIThemeConfig, ThemeMode } from "../theme/types";
import { parseGenerativeUIResponseEnvelope } from "../schema/content.schema";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";

type SharedProps = {
  theme?: GenerativeUIThemeConfig;
  mode?: ThemeMode;
  registry?: GuiComponentRegistry;
  blockRenderers?: BlockRendererRegistry;
  formContext?: FormHostContext;
};

type Props = SharedProps &
  (
    | { response: unknown; blocks?: never }
    | { blocks: unknown[]; response?: never }
  );

export function AIResponseRenderer({
  response,
  blocks,
  theme,
  mode = "inherit",
  registry,
  blockRenderers = defaultBlockRendererRegistry,
  formContext,
}: Props) {
  const parsedResponse =
    response === undefined
      ? null
      : parseGenerativeUIResponseEnvelope(response);
  const responseError =
    parsedResponse && !parsedResponse.success ? parsedResponse.error : null;
  const rawBlocks =
    response === undefined
      ? blocks
      : parsedResponse?.success
        ? parsedResponse.data.blocks
        : [];
  const renderBudget = createRenderBudget();

  return (
    <GenerativeUIProvider
      theme={theme}
      mode={mode}
      registry={registry}
      formContext={formContext}
    >
      <BlockRendererRegistryProvider registry={blockRenderers}>
        <div className="gui-stack gui-gap-md">
          {responseError ? (
            <UnsupportedContentRenderer
              message="ساختار پاسخ هوش مصنوعی معتبر نیست."
              details={responseError}
              raw={response}
            />
          ) : !rawBlocks?.length ? (
            <p className="gui-text-sm gui-muted">محتوایی برای نمایش وجود ندارد.</p>
          ) : (
            rawBlocks.map((raw, index) => (
              <Fragment key={getBlockKey(raw, index)}>
                {renderRawContentBlock(raw, String(index), undefined, renderBudget)}
              </Fragment>
            ))
          )}
        </div>
      </BlockRendererRegistryProvider>
    </GenerativeUIProvider>
  );
}

function getBlockKey(raw: unknown, index: number): string {
  if (typeof raw !== "object" || raw === null) return `unknown:${index}`;
  const block = raw as { type?: unknown; id?: unknown };
  const type = typeof block.type === "string" ? block.type : "unknown";
  const id = typeof block.id === "string" ? block.id : index;
  return `${type}:${id}:${index}`;
}
