import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useMemo, useState } from "react";

export type OwnerOption = { id: string; label: string };

type Props = {
  options: OwnerOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
};

export function SearchableOwnerSelect({
  options,
  value,
  onChange,
  placeholder = "انتخاب…",
  disabled,
  id,
}: Props) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div className="space-y-2">
      {options.length > 6 ? (
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجو در فهرست…"
          disabled={disabled}
          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
        />
      ) : null}
      <Select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value);
          setQuery("");
        }}
        className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
      >
        <option value="">{placeholder}</option>
        {filtered.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </Select>
      
      {query && filtered.length === 0 ? (
        <p className="text-xs text-warning">نتیجه‌ای یافت نشد.</p>
      ) : null}
    </div>
  );
}