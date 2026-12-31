export function WorkflowActionDisabledHint({
  reasons,
}: {
  reasons: string[];
}) {
  const unique = [...new Set(reasons.filter(Boolean))];
  if (unique.length === 0) {
    return null;
  }
  return (
    <p className="text-xs leading-5 text-text-secondary" role="note">
      <span className="font-semibold text-text-primary">برای فعال شدن دکمه: </span>
      {unique.join(" ")}
    </p>
  );
}