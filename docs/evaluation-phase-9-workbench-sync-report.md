# Phase 9 — Evaluation Workbench Synchronization Report

**تاریخ:** 2026-12-29  
**هدف:** رفع Stale UI کارتابل participation پس از mutationهای تخصیص ارزیابی

---

## 1. Audit (Read-only) — یافته‌ها

### 1.1 Queryهای `participation-workbench`

| محل | Query key (قبل از Phase 9) |
|-----|----------------------------|
| `useEvaluationParticipationWorkbench.ts` | `["evaluation", companyId, "participation-workbench"]` |
| `DevelopmentPlanWorkspace.tsx` | همان (در `invalidate`) |
| `EvaluationAssignmentInitialAiSection.tsx` | فقط در `extraInvalidateQueryKeys` چت خودارزیابی |

**تنها منبع fetch:** `getEvaluationParticipationWorkbench` — `refetchOnWindowFocus: true`، بدون `staleTime` اختصاصی.

### 1.2 Queryهای مرتبط کارتابل

| Key | مصرف |
|-----|------|
| `participation-admin-goal-approvals` | `useAdminGoalApprovalsQueue` |
| `hub-self-assessment` / `hub-final-result` / `hub-final-form` | `ParticipationEvaluateeAnalysisListItems` (ردیف‌های بازشده) |

### 1.3 Mutationها vs Invalidation (قبل)

| عملیات | Workbench invalidate؟ | Admin goals queue؟ |
|--------|------------------------|-------------------|
| Goals (صفحه تخصیص) | ❌ | ❌ |
| Submit Final (صفحه + EndAiSection) | ❌ | — |
| Submit Self Assessment | فقط از چت AI (initial extra) | ❌ |
| Publish نتیجه (async + poll result) | ❌ | — |
| Final retry / sync-analysis delivered | ❌ | — |
| Dev plan workspace mutations | ✅ | — |
| Phase/status (scheduler poll) | ❌ تا focus تب | — |

### 1.4 علت ریشه‌ای

- **کلید query پراکنده** (رشته‌های تکراری در چند فایل) و **بدون helper مشترک** برای invalidation.
- مسیر اصلی کاربر: mutation روی `EvaluationAssignmentPage` → بازگشت به `/evaluation/participation` **بدون** تعویض focus پنجره → cache workbench کهنه می‌ماند.
- انتشار نتیجه **async** است؛ تا `refetchOnWindowFocus` یا poll جداگانه، `resultStatus` / `resultPublishedAt` در کارتابل قدیمی است.

### 1.5 Polling (بدون تغییر رفتار)

| مکان | فاصله | ارزیابی |
|------|--------|---------|
| `assignmentQuery` / `resultQuery` روی صفحه تخصیص | ۴s در انتظار AI | لازم؛ invalidation workbench با انتشار result اضافه شد |
| `syncEvaluationFinalAnalysisChat` در چت | ۸s | لازم؛ پس از `delivered` workbench invalidate می‌شود |
| `refetchOnWindowFocus` workbench | focus | mitigation قبلی |

**عمداً** `invalidateQueries({ queryKey: ["evaluation", companyId] })` گسترده استفاده **نشد**.

---

## 2. طرح اصلاح (اجرا شده)

1. ماژول **`evaluationParticipationQueryKeys.ts`**: کلیدهای canonical + توابع:
   - `invalidateParticipationWorkbench`
   - `invalidateParticipationGoalsCartable` (workbench + admin approvals)
   - `invalidateParticipationAfterAssignmentProgress` (workbench + hub detail بر اساس scope)
2. وصل کردن invalidation **هدفمند** به mutationها و transitionهای polling (status/phase/result PUBLISHED).
3. یکسان‌سازی hub keys در `ParticipationEvaluateeAnalysisListItems`.

---

## 3. فایل‌های تغییرکرده

| فایل | تغییر |
|------|--------|
| `frontend/src/evaluation/evaluationParticipationQueryKeys.ts` | **جدید** — keys + invalidation helpers |
| `frontend/src/evaluation/evaluationParticipationQueryKeys.test.ts` | **جدید** — unit tests |
| `frontend/src/evaluation/hooks/useEvaluationParticipationWorkbench.ts` | استفاده از key helper |
| `frontend/src/evaluation/hooks/useAdminGoalApprovalsQueue.ts` | استفاده از key helper |
| `frontend/src/pages/EvaluationAssignmentPage.tsx` | goals / final submit + effects برای phase/status/publish |
| `frontend/src/evaluation/EvaluationAssignmentInitialAiSection.tsx` | self-assessment submit/retry + workbench key |
| `frontend/src/evaluation/EvaluationAssignmentEndAiSection.tsx` | final submit + workbench در extraInvalidate |
| `frontend/src/evaluation/EvaluationAssignmentSharedAiChat.tsx` | پس از `sync-analysis` → `delivered` + workbench/result |
| `frontend/src/components/evaluation/development-plan/DevelopmentPlanWorkspace.tsx` | helper به‌جای literal |
| `frontend/src/components/evaluation/participation/ParticipationEvaluateeAnalysisListItems.tsx` | hub keys مرکزی |
| `frontend/src/pages/EvaluationDevelopmentPlanActionPage.tsx` | invalidate workbench پس از progress |

**Backend / Auth:** بدون تغییر.

---

## 4. راهکار به تفکیک عملیات

| عملیات | Invalidation |
|--------|----------------|
| Goals workflow | `invalidateParticipationGoalsCartable` |
| Submit self-assessment | `invalidateParticipationAfterAssignmentProgress(..., "selfAssessment")` |
| Submit final form | `... "finalForm"` |
| Result published (poll / sync delivered) | `... "result"` (+ hub final) |
| Assignment status → COMPLETED | `... "result"` |
| `currentPhase` تغییر (poll) | `invalidateParticipationWorkbench` |
| Dev plan progress | `invalidateParticipationWorkbench` |

---

## 5. تست‌ها

```text
npm run test -- --run src/evaluation/evaluationParticipationQueryKeys.test.ts
→ 5 passed
```

Suite کامل frontend: **298 tests passed** (۵ تست جدید + بقیه بدون regression).

---

## 6. بدهی‌های باقی‌مانده

- **E2E دستی:** submit نهایی → بازگشت فوری به participation بدون alt-tab — badge انتشار باید به‌روز باشد.
- **`getEvaluationParticipationAssignments`:** همچنان بدون مصرف‌کننده در UI (فقط workbench).
- **External submit (Phase 8):** invalidate از صفحه خارجی لازم نیست (کاربر evaluatee داخلی کارتابل را از session دیگر می‌بیند؛ workbench با focus/refetch یا بازدید بعدی).
- **History panel** admin goals: پس از approve از صفحه تخصیص، history query جداگانه invalidate نمی‌شود (فقط queue + workbench).

---

*پایان گزارش Phase 9*