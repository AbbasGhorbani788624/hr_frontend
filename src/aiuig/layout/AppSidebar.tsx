"use client";

import {
  MessageSquarePlus,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import type { ChatConversationSummary } from "@/chat/use-chat-session";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { ScrollArea } from "@/ui/scroll-area";
import { Separator } from "@/ui/separator";
import { cn } from "@/lib/utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  onToggle: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  conversations: ChatConversationSummary[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
};

export function AppSidebar({
  open,
  onClose,
  onToggle,
  search,
  onSearchChange,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
}: Props) {
  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <>
      <div
        className={cn(
          "absolute inset-0 z-40 bg-black/40 lg:hidden",
          open ? "block" : "hidden"
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          "absolute inset-y-0 right-0 z-50 flex flex-col border-l bg-sidebar text-sidebar-foreground transition-[width] lg:static lg:inset-auto",
          open ? "w-72" : "w-12"
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b p-2",
            open ? "justify-between gap-2" : "justify-center"
          )}
        >
          {open ? (
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
              </div>
              <span className="truncate font-semibold">AI Studio</span>
            </div>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={onToggle}
            aria-label={open ? "Collapse chat history" : "Expand chat history"}
          >
            {open ? (
              <PanelRightClose className="size-4" />
            ) : (
              <PanelRightOpen className="size-4" />
            )}
          </Button>
        </div>

        <div className={cn("space-y-2", open ? "p-3" : "p-1.5")}>
          <Button
            type="button"
            className={cn("w-full", open ? "justify-start" : "justify-center")}
            size={open ? "default" : "icon"}
            onClick={onNewChat}
            aria-label="New chat"
          >
            <MessageSquarePlus className="size-4" />
            {open ? <span>New chat</span> : null}
          </Button>
          {open ? (
            <div className="relative">
              <Search className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search conversations"
                className="pr-8"
                aria-label="Search conversations"
              />
            </div>
          ) : null}
        </div>

        {open ? <Separator className="my-3" /> : null}

        {open ? (
          <ScrollArea className="flex-1 px-2">
            <div className="space-y-1 pb-4">
              {filtered.length === 0 ? (
                <p className="px-2 py-4 text-sm text-muted-foreground">
                  {conversations.length === 0
                    ? "No conversations yet."
                    : "No conversations match your search."}
                </p>
              ) : (
                filtered.map((conversation) => (
                  <Button
                    key={conversation.id}
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      onSelectConversation(conversation.id);
                      onClose();
                    }}
                    className={cn(
                      "h-auto w-full flex-col items-stretch justify-start rounded-lg px-3 py-2 text-right transition-colors hover:bg-sidebar-accent",
                      activeConversationId === conversation.id &&
                        "bg-sidebar-accent"
                    )}
                  >
                    <p className="truncate text-sm font-medium">
                      {conversation.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {conversation.preview}
                    </p>
                  </Button>
                ))
              )}
            </div>
          </ScrollArea>
        ) : (
          <div className="flex-1" />
        )}

        <div className={cn("border-t", open ? "p-3" : "p-1.5")}>
          <Button
            type="button"
            variant="ghost"
            size={open ? "default" : "icon"}
            className={cn("w-full", open ? "justify-start" : "justify-center")}
            aria-label="Settings"
          >
            <Settings className="size-4" />
            {open ? <span>Settings</span> : null}
          </Button>
          {open ? (
            <p className="mt-2 px-2 text-xs text-muted-foreground">
              Settings panel placeholder (local demo).
            </p>
          ) : null}
        </div>
      </aside>
    </>
  );
}
