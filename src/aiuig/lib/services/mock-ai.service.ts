import type { ContentBlock } from "@/core/schema";

export type MockAiResult = {
  blocks: ContentBlock[];
};

const DELAY_MS = 900;

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The request was aborted.", "AbortError"));
      return;
    }

    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timeout);
      reject(new DOMException("The request was aborted.", "AbortError"));
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export async function fetchMockAiResponse(
  userMessage: string,
  signal?: AbortSignal
): Promise<MockAiResult> {
  await wait(DELAY_MS, signal);
  const normalized = userMessage.trim().toLowerCase();

  if (normalized.includes("combined") || normalized.includes("dashboard")) {
    return { blocks: combinedResponse };
  }
  if (
    normalized.includes("compose") ||
    normalized.includes("layout ui") ||
    normalized.includes("composable")
  ) {
    return { blocks: composeExample };
  }
  if (normalized.includes("markdown") || normalized.includes("explain")) {
    return { blocks: markdownExample };
  }
  if (normalized.includes("chart") || normalized.includes("sales")) {
    return { blocks: chartExample };
  }
  if (normalized.includes("table") || normalized.includes("employees")) {
    return { blocks: tableExample };
  }
  if (normalized.includes("image") || normalized.includes("photo")) {
    return { blocks: imageExample };
  }
  if (normalized.includes("code") || normalized.includes("typescript")) {
    return { blocks: codeExample };
  }
  if (normalized.includes("math") || normalized.includes("formula")) {
    return { blocks: mathExample };
  }
  if (normalized.includes("json") || normalized.includes("payload")) {
    return { blocks: jsonExample };
  }
  if (normalized.includes("form") || normalized.includes("survey")) {
    return { blocks: formExample };
  }
  if (normalized.includes("video")) {
    return { blocks: videoExample };
  }
  if (normalized.includes("tool")) {
    return { blocks: toolExample };
  }
  if (normalized.includes("stat") || normalized.includes("custom")) {
    return { blocks: customExample };
  }
  if (normalized.includes("pdf")) {
    return { blocks: pdfExample };
  }
  if (normalized.includes("map") || normalized.includes("location")) {
    return { blocks: mapExample };
  }
  if (normalized.includes("error")) {
    throw new Error("Mock service failed to generate a response.");
  }

  return {
    blocks: [
      {
        type: "text",
        content: `I received your message. This demo uses **mock responses** only.\n\nTry one of the welcome prompts, or include keywords like \`chart\`, \`table\`, \`combined\`, \`form\`, or \`code\` in your message.`,
      },
    ],
  };
}

const markdownExample: ContentBlock[] = [
  {
    type: "text",
    content: `## Markdown support\n\nThis assistant renders GitHub Flavored Markdown:\n\n- **Bold** and *italic* text\n- Task lists:\n  - [x] Validate content blocks\n  - [ ] Connect real AI backend\n\n| Feature | Status |\n| --- | --- |\n| Tables in markdown | Supported |\n| Rich blocks | Supported |`,
  },
];

const chartExample: ContentBlock[] = [
  {
    type: "text",
    content: "Quarterly sales performance (mock data):",
  },
  {
    type: "chart",
    chartType: "bar",
    title: "Quarterly sales",
    description: "Revenue vs target by quarter",
    xKey: "quarter",
    data: [
      { quarter: "Q1", revenue: 420, target: 400 },
      { quarter: "Q2", revenue: 510, target: 480 },
      { quarter: "Q3", revenue: 470, target: 500 },
      { quarter: "Q4", revenue: 620, target: 580 },
    ],
    series: [
      { key: "revenue", name: "Revenue", color: "#2563eb" },
      { key: "target", name: "Target", color: "#94a3b8" },
    ],
  },
];

const tableExample: ContentBlock[] = [
  {
    type: "table",
    title: "Team roster",
    columns: [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
      { key: "location", label: "Location" },
      { key: "score", label: "Score", align: "right" },
    ],
    rows: [
      { name: "Alex Chen", role: "Designer", location: "Berlin", score: 92 },
      { name: "Sam Rivera", role: "Engineer", location: "Austin", score: 88 },
      { name: "Jordan Lee", role: "PM", location: "Toronto", score: 95 },
    ],
  },
];

const imageExample: ContentBlock[] = [
  {
    type: "text",
    content: "Here is a sample image block with caption support:",
  },
  {
    type: "image",
    url: "https://picsum.photos/seed/aistudio/960/540",
    alt: "Abstract placeholder landscape",
    caption: "Demo image from picsum.photos (allowlist external media in production).",
  },
];

const codeExample: ContentBlock[] = [
  {
    type: "text",
    content: "Example TypeScript utility with syntax highlighting:",
  },
  {
    type: "code",
    language: "typescript",
    filename: "validate-block.ts",
    code: `import { contentBlockSchema } from "@/core/schema";

export function validateBlock(input: unknown) {
  const result = contentBlockSchema.safeParse(input);
  if (!result.success) {
    return { ok: false as const, issues: result.error.issues };
  }
  return { ok: true as const, data: result.data };
}`,
  },
];

const mathExample: ContentBlock[] = [
  {
    type: "text",
    content: "The quadratic formula:",
  },
  {
    type: "math",
    expression: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
    displayMode: true,
  },
];

const jsonExample: ContentBlock[] = [
  {
    type: "json",
    title: "API payload",
    data: {
      id: "msg_01H",
      status: "complete",
      tokens: { input: 128, output: 412 },
      blocks: [{ type: "text", content: "Hello" }],
    },
  },
];

const formExample: ContentBlock[] = [
  {
    type: "form",
    title: "Product feedback",
    description: "Submissions are stored locally in this demo.",
    submitLabel: "Send feedback",
    fields: [
      {
        fieldType: "text",
        name: "name",
        label: "Name",
        required: true,
        minLength: 2,
      },
      {
        fieldType: "email",
        name: "email",
        label: "Email",
        required: true,
      },
      {
        fieldType: "select",
        name: "topic",
        label: "Topic",
        required: true,
        options: [
          { value: "ux", label: "UX" },
          { value: "performance", label: "Performance" },
          { value: "other", label: "Other" },
        ],
      },
      {
        fieldType: "textarea",
        name: "comments",
        label: "Comments",
        rows: 4,
      },
      {
        fieldType: "checkbox",
        name: "subscribe",
        label: "Email me about updates",
      },
    ],
  },
];

const videoExample: ContentBlock[] = [
  {
    type: "video",
    title: "Sample clip",
    url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm",
    poster: "https://picsum.photos/seed/video/640/360",
  },
];

const toolExample: ContentBlock[] = [
  {
    type: "tool_result",
    toolName: "web_search",
    status: "success",
    summary: "Found 3 relevant documents about structured UI responses.",
    data: {
      query: "structured AI UI blocks",
      results: [
        { title: "Designing typed AI outputs", url: "https://example.com/a" },
        { title: "Safe rendering pipelines", url: "https://example.com/b" },
      ],
    },
  },
];

const customExample: ContentBlock[] = [
  {
    type: "text",
    content: "Predefined custom components from the default registry:",
  },
  {
    type: "custom",
    component: "StatCard",
    props: { label: "Active users", value: "12.4k", trend: "+8%", hint: "vs last week" },
  },
  {
    type: "custom",
    component: "ProgressCard",
    props: {
      title: "Migration progress",
      value: 72,
      max: 100,
      description: "Backend integration rollout",
    },
  },
  {
    type: "custom",
    component: "InfoCard",
    props: {
      title: "Security note",
      body: "Custom components never execute model-generated code.",
      variant: "warning",
    },
  },
];

const pdfExample: ContentBlock[] = [
  {
    type: "pdf",
    title: "Sample PDF",
    url: "https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf",
  },
];

const mapExample: ContentBlock[] = [
  {
    type: "map",
    center: { lat: 48.8566, lng: 2.3522 },
    zoom: 12,
    markers: [
      {
        lat: 48.8584,
        lng: 2.2945,
        label: "Eiffel Tower",
        description: "Paris landmark",
      },
      {
        lat: 48.8606,
        lng: 2.3376,
        label: "Louvre",
        description: "Art museum",
      },
    ],
  },
];

const composeExample: ContentBlock[] = [
  {
    type: "text",
    content:
      "Composable dashboard (illustrative KPIs) using **layout**, **grid**, and **card** blocks:",
  },
  {
    type: "layout",
    direction: "column",
    gap: "md",
    title: "Executive overview",
    children: [
      {
        type: "grid",
        columns: 2,
        gap: "md",
        children: [
          {
            type: "card",
            title: "Revenue",
            variant: "muted",
            children: [
              {
                type: "custom",
                component: "StatCard",
                props: {
                  label: "MRR",
                  value: "$84k",
                  trend: "+6%",
                  hint: "Illustrative",
                },
              },
            ],
          },
          {
            type: "card",
            title: "Pipeline",
            children: [
              {
                type: "custom",
                component: "ProgressCard",
                props: {
                  title: "Quota attainment",
                  value: 68,
                  max: 100,
                  description: "Demo data",
                },
              },
            ],
          },
        ],
      },
      {
        type: "card",
        title: "Notes",
        children: [
          {
            type: "text",
            content:
              "Nested blocks are validated by Zod and rendered recursively without executing model code.",
          },
        ],
      },
    ],
  },
];

const combinedResponse: ContentBlock[] = [
  {
    type: "text",
    content:
      "### Executive summary\n\nHere's a mixed response with narrative, visualization, and tabular detail.",
  },
  {
    type: "chart",
    chartType: "line",
    title: "Weekly active users",
    xKey: "week",
    data: [
      { week: "W1", users: 1200, sessions: 3400 },
      { week: "W2", users: 1350, sessions: 3600 },
      { week: "W3", users: 1280, sessions: 3550 },
      { week: "W4", users: 1520, sessions: 4100 },
    ],
    series: [
      { key: "users", name: "Users", color: "#2563eb" },
      { key: "sessions", name: "Sessions", color: "#16a34a" },
    ],
  },
  {
    type: "table",
    title: "Top channels",
    columns: [
      { key: "channel", label: "Channel" },
      { key: "signups", label: "Signups", align: "right" },
      { key: "conversion", label: "Conversion", align: "right" },
    ],
    rows: [
      { channel: "Organic", signups: 420, conversion: "3.2%" },
      { channel: "Referral", signups: 180, conversion: "5.1%" },
      { channel: "Paid", signups: 260, conversion: "2.4%" },
    ],
  },
  {
    type: "text",
    content:
      "**Conclusion:** Engagement improved in W4. Next step: connect this renderer to a validated backend API response.",
  },
];

