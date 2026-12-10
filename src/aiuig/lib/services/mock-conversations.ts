export type MockConversation = {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
};

export const MOCK_CONVERSATIONS: MockConversation[] = [
  {
    id: "conv-1",
    title: "Q4 sales dashboard",
    updatedAt: "2026-10-13T14:22:00.000Z",
    preview: "Combined chart and table analysis",
  },
  {
    id: "conv-2",
    title: "Feedback form prototype",
    updatedAt: "2026-10-12T09:10:00.000Z",
    preview: "Interactive form block demo",
  },
  {
    id: "conv-3",
    title: "Map & PDF examples",
    updatedAt: "2026-10-10T16:45:00.000Z",
    preview: "Rich media renderer walkthrough",
  },
  {
    id: "conv-4",
    title: "TypeScript helper",
    updatedAt: "2026-10-08T11:05:00.000Z",
    preview: "Code block with Shiki highlighting",
  },
];
