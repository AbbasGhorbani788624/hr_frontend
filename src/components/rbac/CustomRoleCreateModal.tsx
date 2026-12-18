import { useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";

type CustomRoleCreateModalProps = {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    code: string;
    description: string | null;
  }) => void;
};

export function CustomRoleCreateModal({
  isOpen,
  isPending,
  onClose,
  onSubmit,
}: CustomRoleCreateModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");

  const handleClose = () => {
    if (isPending) return;
    setName("");
    setCode("");
    setDescription("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title="نقش سفارشی جدید"
      description="کد نقش در شرکت یکتا است و برای یکپارچگی با سامانه بهتر است با حروف لاتین و underscore باشد."
      onClose={handleClose}
      closeDisabled={isPending}
      footer={
        <>
          <Button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
          >
            انصراف
          </Button>
          <Button
            type="button"
            disabled={isPending || !name.trim() || !code.trim()}
            onClick={() =>
              onSubmit({
                name: name.trim(),
                code: code.trim().toUpperCase().replace(/\s+/g, "_"),
                description: description.trim() ? description.trim() : null,
              })
            }
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            ایجاد نقش
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="block text-xs font-semibold text-text-secondary">
          نام نقش
          <Input
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            maxLength={150}
            className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
            placeholder="مثلاً مسئول منابع انسانی"
          />
        </label>
        <label className="block text-xs font-semibold text-text-secondary">
          کد نقش
          <Input
            value={code}
            onChange={(event) => setCode(event.currentTarget.value)}
            maxLength={50}
            dir="ltr"
            className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-left"
            placeholder="HR_DELEGATE"
          />
        </label>
        <label className="block text-xs font-semibold text-text-secondary">
          توضیح (اختیاری)
          <Textarea
            value={description}
            onChange={(event) => setDescription(event.currentTarget.value)}
            maxLength={2000}
            className="mt-1 min-h-20 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
      </div>
    </Modal>
  );
}