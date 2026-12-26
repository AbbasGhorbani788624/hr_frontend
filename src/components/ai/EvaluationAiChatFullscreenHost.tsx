import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FullscreenChatLauncher } from "./FullscreenChatLauncher";
import { FullscreenChatShell } from "./FullscreenChatShell";

type EvaluationAiChatFullscreenHostProps = {
  title: string;
  workspaceTitle?: string;
  description: string;
  launcherDescription?: string;
  launcherLabel?: string;
  statusSlot?: ReactNode;
  toolbarSlot?: ReactNode;
  headerExtras?: ReactNode;
  isProcessing?: boolean;
  launcherDisabled?: boolean;
  messagePreview?: string;
  /** باز کردن لایهٔ تمام‌صفحه (مثلاً پس از کلیک «خودارزیابی») */
  requestOpen?: boolean;
  children: ReactNode;
};

export function EvaluationAiChatFullscreenHost({
  title,
  workspaceTitle,
  description,
  launcherDescription,
  launcherLabel,
  statusSlot,
  toolbarSlot,
  headerExtras,
  isProcessing,
  launcherDisabled,
  messagePreview,
  requestOpen = false,
  children,
}: EvaluationAiChatFullscreenHostProps) {
  const [open, setOpen] = useState(false);
  const [keepChatMounted, setKeepChatMounted] = useState(false);

  useEffect(() => {
    if (!requestOpen) {
      return;
    }
    setKeepChatMounted(true);
    setOpen(true);
  }, [requestOpen]);

  const handleOpen = () => {
    setKeepChatMounted(true);
    setOpen(true);
  };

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
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const portalTarget =
    typeof document !== "undefined" ? document.body : null;

  const fullscreenLayer =
    keepChatMounted && portalTarget
      ? createPortal(
          <div
            className={
              open
                ? "evaluation-immersive-chat"
                : "evaluation-immersive-chat evaluation-immersive-chat--hidden"
            }
            dir="rtl"
            role={open ? "dialog" : undefined}
            aria-modal={open ? true : undefined}
            aria-hidden={!open}
          >
            <FullscreenChatShell
              appearance="evaluation"
              title={workspaceTitle ?? title}
              description={description}
              onClose={() => setOpen(false)}
              statusSlot={statusSlot}
              toolbarSlot={toolbarSlot}
              isProcessing={isProcessing}
            >
              {children}
            </FullscreenChatShell>
          </div>,
          portalTarget,
        )
      : null;

  return (
    <>
      <div className="space-y-4">
        {headerExtras}
        {!open ? (
          <FullscreenChatLauncher
            onOpen={handleOpen}
            title={title}
            description={launcherDescription ?? description}
            label={launcherLabel}
            disabled={launcherDisabled}
            messagePreview={messagePreview}
          />
        ) : (
          <p className="text-center text-xs text-text-secondary">
            دستیار باز است — با دکمه{" "}
            <span className="font-semibold text-primary">بازگشت</span> در گوشهٔ
            صفحه می‌توانید به اینجا برگردید.
          </p>
        )}
      </div>
      {fullscreenLayer}
    </>
  );
}