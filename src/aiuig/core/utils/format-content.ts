import type { ContentBlock, JsonValue } from "../types/content";

export function blocksToPlainText(blocks: ContentBlock[]): string {
  return blocks.map(blockToPlainText).filter(Boolean).join("\n\n");
}

function blockToPlainText(block: ContentBlock): string {
  switch (block.type) {
    case "text":
      return block.content;
    case "code":
      return block.code;
    case "table": {
      const rows = block.rows.map((row) =>
        block.columns.map(({ key }) => formatCell(row[key])).join("\t")
      );
      return [
        block.title,
        block.columns.map(({ label }) => label).join("\t"),
        ...rows,
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "chart": {
      const keys = Array.from(
        new Set(block.data.flatMap((row) => Object.keys(row)))
      );
      return [
        block.title,
        keys.join("\t"),
        ...block.data.map((row) =>
          keys.map((key) => formatCell(row[key])).join("\t")
        ),
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "image":
      return [block.alt, block.caption, block.url].filter(Boolean).join("\n");
    case "video":
    case "pdf":
      return [block.title, block.url].filter(Boolean).join("\n");
    case "math":
      return block.expression;
    case "json":
      return JSON.stringify(block.data, null, 2);
    case "generic":
      return JSON.stringify(block.data, null, 2);
    case "form":
      return [block.title, block.description].filter(Boolean).join("\n");
    case "action_button":
      return block.label;
    case "map":
      return [
        `${block.center.lat}, ${block.center.lng}`,
        ...block.markers.map(
          (marker) =>
            `${marker.label}: ${marker.lat}, ${marker.lng}${
              marker.description ? ` — ${marker.description}` : ""
            }`
        ),
      ].join("\n");
    case "custom":
      return `${block.component}\n${JSON.stringify(block.props, null, 2)}`;
    case "layout":
    case "grid":
    case "card":
      return [
        block.title,
        block.type === "card" ? block.description : undefined,
        ...block.children.map(blockToPlainText),
      ]
        .filter(Boolean)
        .join("\n\n");
    case "tool_result":
      return [
        `${block.toolName} (${block.status})`,
        block.summary,
        block.data === undefined ? undefined : JSON.stringify(block.data, null, 2),
      ]
        .filter(Boolean)
        .join("\n");
  }
}

function formatCell(value: JsonValue | undefined) {
  if (value === undefined || value === null) return "";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[\t\r\n"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
