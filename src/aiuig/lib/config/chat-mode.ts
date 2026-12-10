export type ChatMode = "mock" | "api";

/** Use local fixtures only when explicitly selected for development. */
export function getChatMode(): ChatMode {
  return import.meta.env.VITE_CHAT_MODE === "mock" ? "mock" : "api";
}

export function isMockChatMode(): boolean {
  return getChatMode() === "mock";
}
