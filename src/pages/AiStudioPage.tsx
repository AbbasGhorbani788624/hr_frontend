import { ChatAppLoader } from "../aiuig/chat/ChatAppLoader";

export function AiStudioPage() {
  return (
    <div className="flex h-[calc(100dvh-var(--app-header-height,3.5rem))] min-h-0 flex-col">
      <ChatAppLoader
        conversationOnly
        hideSidebarNewChat
        title="دستیار هوشمند"
        description="گفتگوی آزاد با هوش مصنوعی؛ بدون ستون تاریخچه، تمام‌عرض."
      />
    </div>
  );
}
