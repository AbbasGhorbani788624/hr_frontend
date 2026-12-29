import { Link } from "react-router";
import { useDocumentTitle } from "../navigation/DocumentTitleProvider";

export function NotFoundPage() {
  useDocumentTitle("صفحه پیدا نشد");
  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center" dir="rtl">
      <h1 className="text-xl font-bold text-text-primary">صفحه پیدا نشد</h1>
      <p className="mt-2 text-sm text-text-secondary">
        آدرس واردشده معتبر نیست.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex text-sm font-semibold text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        بازگشت به خانه
      </Link>
    </div>
  );
}