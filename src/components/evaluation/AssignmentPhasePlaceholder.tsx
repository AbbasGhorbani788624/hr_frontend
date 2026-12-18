type AssignmentPhasePlaceholderProps = {
  title: string;
  description: string;
};

export function AssignmentPhasePlaceholder({
  title,
  description,
}: AssignmentPhasePlaceholderProps) {
  return (
    <section
      className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center"
      role="status"
    >
      <h2 className="font-bold text-text-primary">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
    </section>
  );
}