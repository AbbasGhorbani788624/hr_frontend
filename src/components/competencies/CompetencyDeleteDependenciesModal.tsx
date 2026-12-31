import { ExternalLink, LoaderCircle, RefreshCw } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dependencyCategoryHints,
  dependencyCategoryOrder,
  type CompetencyDeleteImpact,
  type CompetencyDependencyItem,
} from "./competencyDeleteImpact";

type CompetencyDeleteDependenciesModalProps = {
  isOpen: boolean;
  competencyName: string;
  impact: CompetencyDeleteImpact | null;
  isLoading: boolean;
  loadError: string;
  isDeleting: boolean;
  onClose: () => void;
  onRecheck: () => void;
  onConfirmDelete: () => void;
};

function DependencyRow({ item }: { item: CompetencyDependencyItem }) {
  return (
    <li className="rounded-xl border border-border bg-input px-3 py-3">
      <p className="text-sm font-semibold text-text-primary">{item.title}</p>
      <p className="mt-1 text-sm text-text-secondary">{item.ownerLabel}</p>
      {item.statusLabel ? (
        <p className="mt-1 text-xs text-text-secondary">
          وضعیت: {item.statusLabel}
        </p>
      ) : null}
      {item.resolveAction ? (
        <p className="mt-2 text-xs leading-5 text-text-secondary">
          {item.resolveAction}
        </p>
      ) : null}
      {item.protectedReason ? (
        <p className="mt-2 text-xs leading-5 text-amber-800 dark:text-amber-200">
          {item.protectedReason}
        </p>
      ) : null}
      {item.managePath && item.managePathLabel ? (
        <Link
          to={item.managePath}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          {item.managePathLabel}
        </Link>
      ) : null}
    </li>
  );
}

export function CompetencyDeleteDependenciesModal({
  isOpen,
  competencyName,
  impact,
  isLoading,
  loadError,
  isDeleting,
  onClose,
  onRecheck,
  onConfirmDelete,
}: CompetencyDeleteDependenciesModalProps) {
  const canDeleteNow = impact?.canDelete === true;
  const dependencies = impact?.dependencies ?? [];

  const grouped = dependencyCategoryOrder.map((category) => ({
    category,
    label: impact?.categorySummary[category]?.label ?? category,
    count: impact?.categorySummary[category]?.count ?? 0,
    items: dependencies.filter((d) => d.category === category),
  }));

  return (
    <Modal
      isOpen={isOpen}
      title="گزارش وابستگی‌های شایستگی"
      description={
        canDeleteNow
          ? "وابستگی مسدودکننده‌ای باقی نمانده است."
          : "تا زمانی که موارد زیر وجود دارد، حذف دائمی از بانک مجاز نیست."
      }
      onClose={onClose}
      closeDisabled={isDeleting}
      footer={
        <>
          <Button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50"
          >
            بستن
          </Button>
          <Button
            type="button"
            onClick={onRecheck}
            disabled={isLoading || isDeleting}
            className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
          >
            {isLoading ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4" aria-hidden="true" />
            )}
            بررسی مجدد
          </Button>
          {canDeleteNow ? (
            <Button
              type="button"
              onClick={onConfirmDelete}
              disabled={isDeleting}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {isDeleting ? "در حال حذف..." : "حذف دائمی"}
            </Button>
          ) : null}
        </>
      }
    >
      <p className="text-sm leading-6 text-text-secondary">
        شایستگی «{competencyName}»
        {canDeleteNow
          ? " اکنون می‌تواند به‌صورت دائمی حذف شود. غیرفعال‌سازی با حذف دائمی فرق دارد؛ این عمل فقط رکورد بانک را پاک می‌کند."
          : " در بخش‌های زیر استفاده شده است. هیچ موردی از اینجا به‌صورت خودکار حذف نمی‌شود."}
      </p>

      {loadError ? (
        <p
          className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {loadError}
        </p>
      ) : null}

      {isLoading && !impact ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال بررسی وابستگی‌ها...
        </p>
      ) : null}

      {impact && !canDeleteNow ? (
        <div className="mt-4 space-y-5">
          {grouped
            .filter((group) => group.count > 0)
            .map((group) => (
              <section key={group.category} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-text-primary">
                    {group.label}
                  </h3>
                  <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                    {toFarsiNumber(String(group.count))} مورد
                  </span>
                </div>
                <p className="text-xs leading-5 text-text-secondary">
                  {dependencyCategoryHints[group.category]}
                </p>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <DependencyRow key={`${item.type}-${item.id}`} item={item} />
                  ))}
                </ul>
              </section>
            ))}
        </div>
      ) : null}
    </Modal>
  );
}