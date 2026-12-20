import { Sparkles } from "lucide-react";

type Props = {
  compact?: boolean;
};

export function EvaluationAiAssistantMascot({ compact = false }: Props) {
  const size = compact ? 88 : 120;

  return (
    <div
      className="relative mx-auto flex items-center justify-center"
      style={{ width: size * 1.6, height: size * 1.35 }}
      aria-hidden="true"
    >
      <span className="evaluation-ai-orbit evaluation-ai-orbit--outer" />
      <span className="evaluation-ai-orbit evaluation-ai-orbit--inner" />
      <span className="evaluation-ai-star evaluation-ai-star--1">
        <Sparkles className="size-3 text-primary" />
      </span>
      <span className="evaluation-ai-star evaluation-ai-star--2">
        <Sparkles className="size-2.5 text-primary/80" />
      </span>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        className="relative z-[1] drop-shadow-[0_12px_28px_color-mix(in_srgb,var(--app-primary)_35%,transparent)]"
      >
        <defs>
          <linearGradient id="eval-bot-body" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--app-surface)" />
            <stop offset="100%" stopColor="color-mix(in srgb, var(--app-primary-light) 55%, var(--app-surface))" />
          </linearGradient>
          <linearGradient id="eval-bot-face" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--app-primary) 85%, #fff)" />
            <stop offset="100%" stopColor="var(--app-primary)" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="28" ry="6" fill="color-mix(in srgb, var(--app-primary) 18%, transparent)" />
        <rect x="32" y="38" width="56" height="52" rx="18" fill="url(#eval-bot-body)" stroke="color-mix(in srgb, var(--app-primary) 25%, var(--app-border))" strokeWidth="2" />
        <rect x="40" y="48" width="40" height="28" rx="10" fill="url(#eval-bot-face)" />
        <path d="M50 58 Q54 62 58 58" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M62 58 Q66 62 70 58" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M52 68 Q60 74 68 68" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="28" cy="56" r="8" fill="url(#eval-bot-body)" stroke="color-mix(in srgb, var(--app-primary) 20%, var(--app-border))" strokeWidth="1.5" />
        <circle cx="92" cy="48" r="8" fill="url(#eval-bot-body)" stroke="color-mix(in srgb, var(--app-primary) 20%, var(--app-border))" strokeWidth="1.5" />
        <rect x="48" y="28" width="24" height="8" rx="4" fill="var(--app-primary)" opacity="0.35" />
        <circle cx="60" cy="24" r="4" fill="var(--app-primary)" />
      </svg>
      <span className="evaluation-ai-typing-bubble">···</span>
    </div>
  );
}