export type ProfileCollectionSectionLayout = "standalone" | "grouped";

export function profileCollectionSectionClassName(
  layout: ProfileCollectionSectionLayout = "standalone",
) {
  return layout === "grouped"
    ? "space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
    : "space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6";
}

export function profileCollectionTitleClassName(
  layout: ProfileCollectionSectionLayout = "standalone",
) {
  return layout === "grouped"
    ? "text-base font-bold text-text-primary"
    : "text-lg font-bold text-text-primary";
}