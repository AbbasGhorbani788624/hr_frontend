import { lazy, Suspense } from "react";
import { CardBlockRenderer } from "../composition/CardBlockRenderer";
import { GridRenderer } from "../composition/GridRenderer";
import { LayoutRenderer } from "../composition/LayoutRenderer";
import { ActionButtonRenderer } from "../renderer/ActionButtonRenderer";
import { CustomComponentRenderer } from "../renderer/CustomComponentRenderer";
import { GenericDataRenderer } from "../renderer/GenericDataRenderer";
import { ImageRenderer } from "../renderer/ImageRenderer";
import { JsonRenderer } from "../renderer/JsonRenderer";
import { MapRenderer } from "../renderer/MapRenderer";
import { PdfRendererLoader } from "../renderer/PdfRendererLoader";
import { TableRenderer } from "../renderer/TableRenderer";
import { ToolResultRenderer } from "../renderer/ToolResultRenderer";
import { VideoRenderer } from "../renderer/VideoRenderer";
import {
  createBlockRendererRegistry,
  defineBlockRenderer,
} from "./block-renderer-registry";

const TextRenderer = lazy(() =>
  import("../renderer/TextRenderer").then((module) => ({
    default: module.TextRenderer,
  }))
);
const ChartRenderer = lazy(() =>
  import("../renderer/ChartRenderer").then((module) => ({
    default: module.ChartRenderer,
  }))
);
const CodeRenderer = lazy(() =>
  import("../renderer/CodeRenderer").then((module) => ({
    default: module.CodeRenderer,
  }))
);
const MathRenderer = lazy(() =>
  import("../renderer/MathRenderer").then((module) => ({
    default: module.MathRenderer,
  }))
);
const FormRenderer = lazy(() =>
  import("../renderer/FormRenderer").then((module) => ({
    default: module.FormRenderer,
  }))
);

function RendererLoading() {
  return <p className="gui-text-sm gui-muted">در حال بارگذاری نمایشگر…</p>;
}

export const defaultBlockRendererRegistry = createBlockRendererRegistry({
  text: defineBlockRenderer("text", (block) => (
    <Suspense fallback={<RendererLoading />}>
      <TextRenderer block={block} />
    </Suspense>
  )),
  table: defineBlockRenderer("table", (block) => (
    <TableRenderer block={block} />
  )),
  chart: defineBlockRenderer("chart", (block) => (
    <Suspense fallback={<RendererLoading />}>
      <ChartRenderer block={block} />
    </Suspense>
  )),
  image: defineBlockRenderer("image", (block) => (
    <ImageRenderer block={block} />
  )),
  video: defineBlockRenderer("video", (block) => (
    <VideoRenderer block={block} />
  )),
  code: defineBlockRenderer("code", (block) => (
    <Suspense fallback={<RendererLoading />}>
      <CodeRenderer block={block} />
    </Suspense>
  )),
  math: defineBlockRenderer("math", (block) => (
    <Suspense fallback={<RendererLoading />}>
      <MathRenderer block={block} />
    </Suspense>
  )),
  json: defineBlockRenderer("json", (block) => (
    <JsonRenderer block={block} />
  )),
  generic: defineBlockRenderer("generic", (block) => (
    <GenericDataRenderer block={block} />
  )),
  form: defineBlockRenderer("form", (block) => (
    <Suspense fallback={<RendererLoading />}>
      <FormRenderer block={block} />
    </Suspense>
  )),
  action_button: defineBlockRenderer("action_button", (block) => (
    <ActionButtonRenderer block={block} />
  )),
  pdf: defineBlockRenderer("pdf", (block) => (
    <PdfRendererLoader block={block} />
  )),
  map: defineBlockRenderer("map", (block) => <MapRenderer block={block} />),
  tool_result: defineBlockRenderer("tool_result", (block) => (
    <ToolResultRenderer block={block} />
  )),
  custom: defineBlockRenderer("custom", (block) => (
    <CustomComponentRenderer block={block} />
  )),
  layout: defineBlockRenderer("layout", (block, keyPath, renderedChildren) => (
    <LayoutRenderer
      block={block}
      keyPath={keyPath}
      renderedChildren={renderedChildren}
    />
  )),
  grid: defineBlockRenderer("grid", (block, keyPath, renderedChildren) => (
    <GridRenderer
      block={block}
      keyPath={keyPath}
      renderedChildren={renderedChildren}
    />
  )),
  card: defineBlockRenderer("card", (block, keyPath, renderedChildren) => (
    <CardBlockRenderer
      block={block}
      keyPath={keyPath}
      renderedChildren={renderedChildren}
    />
  )),
});
