# تحلیل UI/UX فرانت — وضعیت فعلی و الگو برای ارزیابی ۳۶۰

## وضعیت فعلی

| موضوع | وضعیت |
|--------|--------|
| مسیر `/evaluation` | **وجود ندارد** |
| منوی «ارزیابی» | **وجود ندارد** در `DashboardSidebar` |
| ماژول API evaluation | **وجود ندارد**؛ بقیه ماژول‌ها از `lib/api` + React Query |
| فرم داینامیک snapshot | **وجود ندارد**؛ `FormRenderer` در aiuig برای چت است، نه schema بک‌اند |

## نقاط قوت قابل reuse

1. **Shell و نقش‌ها**
   - ادمین: `RequireCompanyAdmin` + `CompanyProvider` + `CompanyAdminPage`
   - کارمند: `DashboardPageShell` + `ProfilePage`؛ `user.employee.companyId` برای tenant
   - Super Admin جدا از scope ارزیابی شرکت

2. **Layout**
   - `MasterDetailLayout`: لیست چرخه/تخصیص چپ، جزئیات راست (دسکتاپ)
   - `StructureFlowStepper` / `ExpectationsFlowSteps`: stepper فاز INITIAL → DURING → FINAL

3. **داده**
   - `@tanstack/react-query` با کلید `["company", companyId, …]`
   - خطا: `getApiErrorMessage` پیام فارسی `response.data.message` را نشان می‌دهد (کد API در بک‌اند تعریف شده)

4. **عملکرد و شایستگی (نزدیک‌ترین تجربه)**
   - `ExpectationsPage` → Hub با تب، راهنمای متنی، فیلتر
   - `PerformanceGoalAiWorkspace`: الگوی «تولید با AI + بازبینی انسان»

## چالش‌های UX مخصوص ۳۶۰

| چالش | راه‌حل UX پیشنهادی |
|------|---------------------|
| سه فاز زمانی با مهلت | نوار فاز + badge `overdue` از `participation-assignments.phaseOverdue` |
| نقش متفاوت در یک تخصیص | کارت «نقش شما: ارزیاب / ارزیابی‌شونده» + disable مسیرهای ممنوع |
| فرم snapshot (سؤال‌های متنوع) | کامپوننت `EvaluationFormRenderer` بر اساس `schema.questions[]` |
| حریم خصوصی during | فقط timeline `published` طرف مقابل؛ raw خود کاربر |
| TOP_DOWN vs PEER در FINAL | مسیریابی شرطی: یک دکمه CTA بر اساس `relationship` |
| ارزیاب خارجی | صفحه standalone بدون `DashboardLayout`، فقط فرم + submit |
| نتیجه evaluatee | صفحه read-only؛ قبل از publish حالت «منتظر انتشار» |

## اطلاعات معماری فرانت پیشنهادی

```
routes.jsx
  /evaluation                    → Admin Hub (cycles)
  /evaluation/participation      → Inbox کارمند
  /evaluation/assignments/:id    → Workspace تکی (فازها به تب/step)
  /evaluation/external/:assignmentId?token=…  → بدون auth (فاز ۷)

components/evaluation/
  api/          → توابع thin روی lib/api (بدون منطق کسب‌وکار)
  hooks/        → useEvaluationAssignment, useParticipationList
  forms/        → EvaluationFormRenderer
  admin/        → cycles, templates, analysis
  participation/→ goals, self-assessment, during, final, result
```

**تفکیک کاربر:**

| persona | ورود اصلی | companyId |
|---------|-----------|-----------|
| COMPANY_ADMIN | `/evaluation` | `useCompany()` |
| EMPLOYEE (evaluatee/evaluator) | `/evaluation/participation` | `user.employee.companyId` |
| External | `/evaluation/external/...` | از token (بدون JWT) |

## اصول UX (برای همه فازها)

- RTL، فونت و رنگ موجود (`primary`, `surface`, `border`)
- هر اقدام مخرب (submit نهایی، publish نتیجه) → Modal تأیید
- بعد از submit → حالت readonly + پیام موفقیت
- Loading skeleton در MasterDetail؛ خطا با `DetailErrorState`
- راهنمای کوتاه بالای هر فاز (مثل `expectationsPageCopy`)
- Deep link: `?assignmentId=` برای باز کردن تخصیص از نوتیفیکیشن

## خارج از scope فرانت v1

- اجرای cron از UI (فقط دکمه اختیاری ادمین برای `process-phase-schedule` در فاز ۹)
- ویرایش اسکیمای Prisma یا migration
- جایگزینی کامل AiStudio برای agentهای تحلیل (فقط نمایش وضعیت/گزارش)