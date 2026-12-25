import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Circle,
  FileText,
  Library,
  LoaderCircle,
  Search,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import {
  getEvaluationFormTemplate,
  pickEvaluationFormTemplates,
  type EvaluationFormTemplatePickerItem,
} from "../../evaluation/api";
import { Input } from "../ui/Input";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Props = {
  companyId: string;
  value: string | null;
  onChange: (templateId: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
  /** عنوان ذخیره‌شده برای نمایش وقتی فرم در لیست جستجو نیست */
  savedTitle?: string | null;
  savedQuestionCount?: number | null;
};

export function EvaluationFormTemplatePicker({
  companyId,
  value,
  onChange,
  disabled = false,
  placeholder = "نام فرم را جستجو کنید…",
  savedTitle,
  savedQuestionCount,
}: Props) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [browsing, setBrowsing] = useState(() => !value);
  const [pickedMeta, setPickedMeta] = useState<{
    title: string;
    questionCount: number;
  } | null>(null);
  const searchInputId = useId();
  const shouldFocusSearchRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!value) {
      setPickedMeta(null);
      setBrowsing(true);
    }
  }, [value]);

  useEffect(() => {
    if (!browsing || !shouldFocusSearchRef.current) {
      return;
    }
    shouldFocusSearchRef.current = false;
    const input = document.getElementById(searchInputId);
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    try {
      input.focus({ preventScroll: true });
    } catch {
      input.focus();
    }
  }, [browsing, searchInputId]);

  const query = useQuery({
    queryKey: ["evaluation", companyId, "form-template-picker", debounced],
    enabled: Boolean(companyId) && !disabled && browsing,
    queryFn: () =>
      pickEvaluationFormTemplates(companyId, {
        q: debounced || undefined,
        limit: 12,
      }),
  });

  const items = query.data ?? [];
  const selectedInList = value
    ? items.find((item) => item.id === value)
    : undefined;

  const orphanTemplateQuery = useQuery({
    queryKey: ["evaluation", companyId, "form-template", value],
    enabled:
      Boolean(companyId) &&
      Boolean(value) &&
      !selectedInList &&
      !pickedMeta &&
      !savedTitle,
    queryFn: () => getEvaluationFormTemplate(companyId, value!),
  });

  const selectedTitle =
    selectedInList?.title ??
    pickedMeta?.title ??
    savedTitle ??
    orphanTemplateQuery.data?.title ??
    null;

  const selectedQuestionCount =
    selectedInList?.questionCount ??
    pickedMeta?.questionCount ??
    savedQuestionCount ??
    orphanTemplateQuery.data?.questions?.length ??
    null;

  const showSelectedSummary =
    Boolean(value) && !browsing && Boolean(selectedTitle || value);

  const selectTemplate = (item: EvaluationFormTemplatePickerItem) => {
    setPickedMeta({ title: item.title, questionCount: item.questionCount });
    onChange(item.id);
    setBrowsing(false);
    setSearch("");
  };

  const clearSelection = () => {
    onChange(null);
    setPickedMeta(null);
    setBrowsing(true);
    setSearch("");
  };

  const openBrowsing = () => {
    shouldFocusSearchRef.current = true;
    setBrowsing(true);
  };

  return (
    <div className="space-y-3">
      {showSelectedSummary ? (
        <div className="relative overflow-hidden rounded-xl border border-success/35 bg-gradient-to-l from-success/10 via-surface to-surface p-4">
          <SelectionGlow />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-right">
                <p className="text-[11px] font-medium text-success">
                  فرم انتخاب‌شده
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-text-primary">
                  {selectedTitle ?? "…"}
                </p>
                {selectedQuestionCount != null ? (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary ring-1 ring-border">
                    <FileText className="size-3" aria-hidden="true" />
                    {toFarsiNumber(String(selectedQuestionCount))} سؤال
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={openBrowsing}
                className="min-h-9 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-text-primary transition hover:border-primary/40 hover:bg-primary-light/10 disabled:opacity-50"
              >
                تغییر فرم
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={clearSelection}
                className="min-h-9 rounded-lg px-3 text-xs font-semibold text-text-secondary transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
              >
                حذف انتخاب
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {browsing ? (
        <div className="rounded-xl border border-border bg-background/40 p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
           
            {value ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setBrowsing(false)}
                className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
              >
                انصراف
              </button>
            ) : null}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              id={searchInputId}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              disabled={disabled}
              placeholder={placeholder}
              className="h-11 rounded-xl border-border bg-surface pr-10 text-sm"
            />
          </div>

          {query.isFetching ? (
            <p className="mt-3 flex items-center gap-2 text-xs text-text-secondary">
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
              در حال بارگذاری فرم‌ها…
            </p>
          ) : null}

          <ul
            className="mt-3 grid gap-2 sm:grid-cols-2"
            role="listbox"
            aria-label="فهرست فرم‌های منتشرشده"
          >
            {items.length === 0 && !query.isFetching ? (
              <li className="sm:col-span-2">
                <EmptyPickerState hasSearch={Boolean(debounced)} />
              </li>
            ) : (
              items.map((item) => (
                <TemplateOptionCard
                  key={item.id}
                  item={item}
                  selected={value === item.id}
                  disabled={disabled}
                  onSelect={() => selectTemplate(item)}
                />
              ))
            )}
          </ul>

         
        </div>
      ) : null}

      {value && !selectedTitle && orphanTemplateQuery.isLoading ? (
        <p className="flex items-center gap-2 text-xs text-text-secondary">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          در حال دریافت جزئیات فرم…
        </p>
      ) : null}
    </div>
  );
}

function SelectionGlow() {
  return (
    <span
      className="pointer-events-none absolute -left-8 -top-8 size-24 rounded-full bg-success/20 blur-2xl"
      aria-hidden="true"
    />
  );
}

function EmptyPickerState({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-4 py-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <FileText className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-text-primary">
        {hasSearch ? "فرمی با این نام پیدا نشد" : "هنوز فرمی برای انتخاب نیست"}
      </p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-text-secondary">
        {hasSearch
          ? "عبارت دیگری امتحان کنید یا اول در قالب‌ها یک فرم بسازید و منتشر کنید."
          : "از بخش قالب‌های ارزیابی یک فرم بسازید، سؤال اضافه کنید و وضعیت را منتشرشده قرار دهید."}
      </p>
      <Link
        to="/evaluation/templates"
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary/90"
      >
        رفتن به قالب‌های ارزیابی
      </Link>
    </div>
  );
}

function TemplateOptionCard({
  item,
  selected,
  disabled,
  onSelect,
}: {
  item: EvaluationFormTemplatePickerItem;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={onSelect}
        role="option"
        aria-selected={selected}
        className={`group flex h-full min-h-[4.5rem] w-full flex-col rounded-xl border p-3 text-right transition ${
          selected
            ? "border-primary bg-primary-light/20 ring-2 ring-primary/25"
            : "border-border bg-surface hover:border-primary/35 hover:bg-primary-light/10"
        } disabled:opacity-50`}
      >
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-bold text-text-primary">
              {item.title}
            </span>
          </span>
          {selected ? (
            <CheckCircle2
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
          ) : (
            <Circle
              className="size-5 shrink-0 text-border group-hover:text-primary/50"
              aria-hidden="true"
            />
          )}
        </span>
        <span className="mt-auto flex items-center justify-between pt-2">
          <span className="text-[11px] text-text-secondary">
            {toFarsiNumber(String(item.questionCount))} سؤال
          </span>
          <span className="rounded-md bg-background/80 px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
            منتشرشده
          </span>
        </span>
      </button>
    </li>
  );
}