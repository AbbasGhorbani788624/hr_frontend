import { Info } from "lucide-react";

type ExpectationsHubGuideProps = {
  title: string;
  body: string;
};

export function ExpectationsHubGuide({ title, body }: ExpectationsHubGuideProps) {
  return (
    <aside
      className="flex gap-3 rounded-xl border border-border/80 bg-background/60 px-4 py-3 text-sm"
      aria-label={title}
    >
      <Info
        className="mt-0.5 size-4 shrink-0 text-primary"
        aria-hidden="true"
      />
      <div>
        <p className="font-semibold text-text-primary">{title}</p>
        <p className="mt-1 leading-6 text-text-secondary">{body}</p>
      </div>
    </aside>
  );
}