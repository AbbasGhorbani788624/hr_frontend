ارزیابی ۳۶۰ — راهنمای پیاده‌سازی Frontend (مرحله‌ای)
=====================================================

این پوشه مکمل backend/docs/evaluation-360-phases است.
Backend فازهای ۰–۹ پیاده شده؛ Frontend هنوز شروع نشده.

ترتیب پیشنهادی:
  README.txt → UI-UX-ANALYSIS.md → phase-00.txt … phase-09.txt
  API-REFERENCE.md برای نگاشت endpoint

قواعد هم‌تراز با Backend:
  - یک Assignment به ازای هر Evaluatee در هر Cycle.
  - INITIAL و DURING برای همه روابط یکسان.
  - TOP_DOWN: فرم نهایی AI → Evaluatee.
  - سایر روابط: قالب Admin → Evaluator (یا لینک خارجی در فاز ۷).
  - Evaluatee فقط publishedSnapshot نتیجه را می‌بیند؛ نه raw فرم Evaluator.

پیش‌نیاز مطالعه:
  - backend/docs/evaluation-360-phases/API.md
  - backend/docs/evaluation-360-phases/README.txt

مرجع کد UI موجود (الگوبرداری):
  - CompanyAdminPage + DashboardPageShell
  - MasterDetailLayout (UsersPage / Structure)
  - PerformanceCompetencyHub + ExpectationsFlowSteps
  - lib/api.ts (axios + getApiErrorMessage)
  - CompanyContext (ادمین) / user.employee.companyId (کارمند)