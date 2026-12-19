import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import {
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
};

export function EvaluationFormTemplatePicker({
  companyId,
  value,
  onChange,
  disabled = false,
  placeholder = "جستجو بر اساس نام فرم…",
}: Props) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "form-template-picker",
      debounced,
    ],
    enabled: Boolean(companyId) && !disabled,
    queryFn: () =>
      pickEvaluationFormTemplates(companyId, {
        q: debounced || undefined,
        limit: 10,
      }),
  });

  const items = query.data ?? [];
  const selectedInList = value
    ? items.find((item) => item.id === value)
    : undefined;

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          disabled={disabled}
          placeholder={placeholder}
          className="h-10 pr-10"
        />
      </div>
      {query.isFetching ? (
        <p className="flex items-center gap-2 text-xs text-text-secondary">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          در حال جستجو…
        </p>
      ) : null}
      <ul className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-border bg-background p-1">
        {items.length === 0 ? (
          <li className="px-3 py-2 text-xs text-text-secondary">
            فرمی یافت نشد. از بخش قالب‌ها یک فرم با حداقل یک سؤال بسازید.
          </li>
        ) : (
          items.map((item) => (
            <TemplateOption
              key={item.id}
              item={item}
              selected={value === item.id}
              onSelect={() => onChange(item.id)}
            />
          ))
        )}
      </ul>
      {value && !selectedInList ? (
        <p className="text-xs text-text-secondary">
          انتخاب فعلی: شناسه {value.slice(0, 8)}… (در لیست اخیر نیست)
        </p>
      ) : null}
    </div>
  );
}

function TemplateOption({
  item,
  selected,
  onSelect,
}: {
  item: EvaluationFormTemplatePickerItem;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={`flex w-full flex-col rounded-lg px-3 py-2 text-right text-sm transition ${
          selected
            ? "bg-primary/10 font-semibold text-primary"
            : "hover:bg-surface"
        }`}
      >
        <span>{item.title}</span>
        <span className="text-[11px] font-normal text-text-secondary">
          {toFarsiNumber(String(item.questionCount))} سؤال
        </span>
      </button>
    </li>
  );
}