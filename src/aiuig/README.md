# AI UI Generative

The host-facing entry point is `src/aiuig/index.ts`. It exports the renderer,
the versioned response and block types, Zod schemas, themes, and registries.
The host owns AI requests and passes data to React; model output is never
evaluated as JSX, HTML, or JavaScript.
Import `src/aiuig/ai-studio.css` in the host application to apply the renderer
styles.

## Response contracts

The AI Studio API wire contract currently emits `schemaVersion: "1.1"` and
accepts `1.0` during the additive rollout. Its complete
message/block shapes, required and optional fields, status/error rules,
per-block constraints, limits, streaming events, and compatibility policy are
documented in
[AI_RESPONSE_CONTRACT.md](../../../backend/src/modules/ai-studio/AI_RESPONSE_CONTRACT.md).
The backend and frontend intentionally keep independent runtime schemas and
share JSON fixtures for conformance tests under `contracts/ai-response/v1/`.

The renderer still consumes its internal envelope:

```ts
{
  version: 1,
  blocks: ContentBlock[]
}
```

`lib/adapters/chat-response.adapter.ts` adapts the versioned API response into
that internal form. It also retains support for the legacy `{ messageId,
blocks }` response during migration. Do not change the API contract to match
the renderer's internal envelope.

All 17 current block types have strict, type-specific content schemas. The
backend repairs or removes unknown/invalid optional fields when the rest of a
known block remains valid, retaining bounded sanitized values for removed
fields in diagnostics. Unknown and irreparable blocks use the Generic Data
Renderer, with a status and diagnostics separate from the displayed data;
healthy siblings remain visible. Generic objects, arrays, nested values, and
long strings are bounded and rendered as inert text, never as HTML or
executable code.
Composition is limited to 4 levels, 12 children per container, and 100 total
tree nodes. The top-level block list has a hard ceiling of 100 items.

Tables support up to 50 columns and 500 rows. Charts support up to 500 points,
20 series, and `bar`, `line`, `area`, or `pie` types. Values used as chart
series must be finite numbers. JSON values are bounded by depth, collection,
key, and string limits. Form fields are strictly typed and bounded. Text is
rendered as Markdown (raw HTML is not enabled); code blocks are display-only.

## Rendering and extension

```tsx
import { AIResponseRenderer } from "./aiuig";
import type { GenerativeUIResponse } from "./aiuig";

function Report({ response }: { response: GenerativeUIResponse }) {
  return <AIResponseRenderer response={response} />;
}
```

To extend rendering, register a host-owned React component with a Zod props
schema through `createRegistry`, then pass the resulting registry to
`AIResponseRenderer`. The model can select only registered names, and supplied
props must be JSON-safe and pass that component's schema. New built-in blocks
should add a discriminated-union variant and its exported Zod schema, register
a renderer in `defaultBlockRenderers`, and add focused schema and renderer
tests.

## Chat and streaming

Chat state, retries, cancellation, and session history live under `chat/`;
API calls and the response adapter live under `lib/services` and
`lib/adapters`. The Chat API supports ordered SSE events with sequence numbers.
Structured blocks reach the renderer only after validation; partial JSON is
never treated as a completed block. The current protocol does not support
resuming a disconnected stream from its last sequence.
