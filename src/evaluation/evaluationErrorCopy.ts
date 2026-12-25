import axios from "axios";
import { getApiErrorMessage } from "../lib/api";

const evaluationErrorCopy: Record<string, string> = {
  FORBIDDEN: "دسترسی مجاز نیست",
  EXTERNAL_ACCESS_REQUIRED: "دسترسی به این فرم فقط از طریق لینک دعوت امکان‌پذیر است",
  EXTERNAL_ACCESS_INVALID: "لینک دسترسی منقضی یا نامعتبر است",
  EXTERNAL_ACCESS_REVOKED: "لینک دسترسی لغو شده است",
  EXTERNAL_ACCESS_EXPIRED: "لینک دسترسی منقضی شده است",
  EXTERNAL_ACCESS_ASSIGNMENT_MISMATCH: "این لینک برای تخصیص دیگری صادر شده است",
  SELF_ASSESSMENT_SUBMITTED: "خودارزیابی قبلاً ارسال شده است",
  GOALS_NOT_LOCKED: "همه اهداف باید قبل از این مرحله قفل شوند",
  GOALS_LOCKED: "اهداف قفل شده‌اند و قابل ویرایش نیستند",
  GOALS_PENDING_AGREEMENT: "اهداف در انتظار توافق هستند",
  GOAL_REJECT_NOT_ALLOWED: "رد اهداف در جریان توافق پشتیبانی نمی‌شود",
  EVALUATOR_AND_ADMIN_APPROVAL_REQUIRED:
    "پس از تأیید ارزیاب و مدیر شرکت می‌توانید اهداف را تأیید کنید",
  EVALUATOR_REQUIRED: "این اقدام فقط برای ارزیاب همان تخصیص مجاز است",
  EVALUATEE_REQUIRED: "این اقدام فقط برای ارزیابی‌شونده همان تخصیص مجاز است",
  ENABLED_RELATIONSHIPS_REQUIRED: "حداقل یک روش ارزیابی باید انتخاب شود",
  INVALID_ENABLED_RELATIONSHIPS: "لیست روش‌های ارزیابی نامعتبر است",
  AI_SUGGESTION_REQUIRED: "ابتدا پیشنهاد هوشمند اهداف را ثبت کنید",
  FINAL_FORM_SUBMITTED: "فرم نهایی قبلاً ارسال شده است",
  FINAL_FORM_ANSWER_REQUIRED: "پاسخ تمام سؤال‌های الزامی لازم است",
  SELF_ASSESSMENT_ANSWER_REQUIRED: "پاسخ تمام سؤال‌های الزامی لازم است",
  DURING_PHASE_CLOSED: "مهلت مرحله حین دوره به پایان رسیده است",
  FINAL_PHASE_CLOSED: "مهلت مرحله پایان دوره به پایان رسیده است",
  EVALUATION_RESULT_NOT_PUBLISHED: "نتیجه هنوز منتشر نشده است",
  EVALUATION_SYNTHESIS_MISSING: "گزارش جمع‌بندی هنوز آماده نیست",
  EVIDENCE_AUTHOR_REQUIRED: "فقط نویسنده می‌تواند شاهد را ویرایش کند",
  INVALID_STRUCTURAL_EVALUATOR:
    "ارزیاب انتخاب‌شده در محدودهٔ ساختاری مجاز نیست",
  SELF_EVALUATION: "ارزیاب و ارزیابی‌شونده نمی‌توانند یک نفر باشند",
  COMPANY_ADMIN_NOT_TOP_DOWN_EVALUATEE:
    "مدیرعامل در ارزیابی بالا به پایین به‌عنوان ارزیابی‌شونده شرکت نمی‌کند",
  NO_ELIGIBLE_EVALUATEES:
    "مدیرعامل در ارزیابی بالا به پایین ارزیابی‌شونده نیست و فرد دیگری در انتخاب نیست",
};

export function getEvaluationErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ code?: unknown }>(error)) {
    const code = error.response?.data?.code;
    if (typeof code === "string" && evaluationErrorCopy[code]) {
      return evaluationErrorCopy[code];
    }
  }
  return getApiErrorMessage(error, fallback);
}
