import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Level = {
  id: string;
  name: string;
  code: string;
  rank: number;
};

const fieldClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm";

export function OrganizationalLevelsPanel({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rank, setRank] = useState("1");
  const [error, setError] = useState("");

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "organizational-levels"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: Level[] }>(
          `/companies/${encodeURIComponent(companyId)}/department-organizational-levels`,
        )
      ).data.data,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/department-organizational-levels`,
        {
          name: name.trim(),
          rank: Number(rank),
        },
      );
    },
    onSuccess: async () => {
      toast.success("رده سازمانی ایجاد شد.");
      setOpen(false);
      setName("");
      setRank("1");
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "organizational-levels"],
      });
    },
    onError: (e) => setError(getApiErrorMessage(e, "ایجاد رده ناموفق بود.")),
  });

  return (
    <div className="rounded-2xl border border-border bg-background/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-text-primary">رده‌های سازمانی واحد</h3>
          <p className="text-xs text-text-secondary">
            مثلاً مدیریت، اداره، معاونت — برای طبقه‌بندی واحدها در ساختار.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setError("");
            setOpen(true);
          }}
          className="h-9 gap-1 rounded-xl border border-primary/40 px-3 text-xs text-primary"
        >
          <Plus className="size-4" />
          رده جدید
        </Button>
      </div>
      {levelsQuery.isLoading ? (
        <LoaderCircle className="size-5 animate-spin text-primary" />
      ) : (
        <ul className="flex flex-wrap gap-2 text-xs">
          {(levelsQuery.data ?? []).length === 0 ? (
            <li className="text-text-secondary">هنوز رده‌ای تعریف نشده است.</li>
          ) : (
            (levelsQuery.data ?? []).map((level) => (
              <li
                key={level.id}
                className="rounded-lg border border-border bg-surface px-2 py-1"
              >
                {level.name}
                <span className="text-text-secondary">
                  {" "}
                  (رتبه {toFarsiNumber(String(level.rank))})
                </span>
              </li>
            ))
          )}
        </ul>
      )}

      <Modal
        isOpen={open}
        title="رده سازمانی جدید"
        onClose={() => !createMutation.isPending && setOpen(false)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={createMutation.isPending || !name.trim()}
              onClick={() => void createMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              ذخیره
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            نام رده
            <Input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
          </label>
          
          <label className="block text-sm font-medium">
            رتبه (عدد)
            <PersianNumberInput
              min={0}
              value={rank}
              onValueChange={setRank}
              className={fieldClass}
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
