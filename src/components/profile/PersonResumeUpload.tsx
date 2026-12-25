import { FileText, LoaderCircle, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { personBasicProfileQueryKey } from "./personProfileQuery";
import {
  personCollectionsQueryKey,
  personResumeUploadPath,
  type PersonCollectionsScope,
} from "./personCollectionsScope";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type ResumeFile = {
  url: string;
  key?: string;
  originalFilename?: string;
};

export function PersonResumeUpload({
  resumeFile,
  scope = { kind: "self" },
}: {
  resumeFile: ResumeFile | null;
  scope?: PersonCollectionsScope;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState("");

  const refresh = async () => {
    if (scope.kind === "self") {
      await queryClient.invalidateQueries({
        queryKey: personBasicProfileQueryKey,
      });
      return;
    }
    await queryClient.invalidateQueries({
      queryKey: personCollectionsQueryKey(scope),
    });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setError("");
    if (file.size > MAX_BYTES) {
      setError("حجم فایل نباید بیشتر از ۵ مگابایت باشد.");
      return;
    }

    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      await api.post(personResumeUploadPath(scope), body);
      await refresh();
      toast.success("رزومه بارگذاری شد.");
    } catch (err) {
      setError(getApiErrorMessage(err, "بارگذاری رزومه انجام نشد."));
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleRemove = async () => {
    setError("");
    setIsRemoving(true);
    try {
      await api.delete(personResumeUploadPath(scope));
      await refresh();
      toast.success("رزومه حذف شد.");
    } catch (err) {
      setError(getApiErrorMessage(err, "حذف رزومه انجام نشد."));
    } finally {
      setIsRemoving(false);
    }
  };

  const apiBase = (
    import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
  ).replace(/\/+$/, "");

  const downloadHref = resumeFile?.url
    ? resumeFile.url.startsWith("http")
      ? resumeFile.url
      : `${apiBase}${resumeFile.url}`
  : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-text-primary">فایل رزومه</h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            PDF یا Word — حداکثر ۵ مگابایت.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <Button
            type="button"
            disabled={isUploading || isRemoving}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            {isUploading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {resumeFile ? "جایگزینی فایل" : "انتخاب فایل"}
          </Button>
          {resumeFile ? (
            <Button
              type="button"
              disabled={isUploading || isRemoving}
              onClick={() => void handleRemove()}
              className="inline-flex items-center gap-2 rounded-xl border border-danger/40 bg-background px-4 py-2 text-sm font-semibold text-danger"
            >
              {isRemoving ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              حذف
            </Button>
          ) : null}
        </div>
      </div>

      {resumeFile && downloadHref ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-background p-4">
          <FileText className="size-8 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text-primary">
              رزومهٔ بارگذاری‌شده
            </p>
            <a
              href={downloadHref}
              target="_blank"
              rel="noreferrer"
              className="mt-1 text-sm text-primary underline-offset-2 hover:underline"
            >
              مشاهده یا دانلود
            </a>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-text-secondary">هنوز رزومه‌ای بارگذاری نشده است.</p>
      )}

      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}