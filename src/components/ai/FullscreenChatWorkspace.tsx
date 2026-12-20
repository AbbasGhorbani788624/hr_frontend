import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FullscreenChatShell } from "./FullscreenChatShell";

type FullscreenChatWorkspaceProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  statusSlot?: ReactNode;
  toolbarSlot?: ReactNode;
  children: ReactNode;
  isProcessing?: boolean;
};

/** Portal-based fullscreen shell (e.g. AI Studio page). */
export function FullscreenChatWorkspace({
  open,
  onClose,
  title,
  description,
  statusSlot,
  toolbarSlot,
  children,
  isProcessing = false,
}: FullscreenChatWorkspaceProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex flex-col bg-background text-text-primary"
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <FullscreenChatShell
        title={title}
        description={description}
        onClose={onClose}
        statusSlot={statusSlot}
        toolbarSlot={toolbarSlot}
        isProcessing={isProcessing}
      >
        {children}
      </FullscreenChatShell>
    </div>,
    document.body,
  );
}