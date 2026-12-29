# Phase 8 — EXTERNAL_CUSTOMER Final Evaluation Publishing (Fix Report)

**تاریخ:** 2026-12-29  
**مرجع:** Phase 7 Finding **H1**

---

## 1. Audit (خلاصه)

| موضوع | یافته |
|--------|--------|
| مسیر EXTERNAL | `POST /api/evaluation/external/assignments/:id/final-form/submit` → `evaluation-external-access.routes.js` → `submitFinalFormForExternalContext` |
| مسیر داخلی | `POST .../final-form/submit` → `evaluation-final-form.service.js` → `submitFinalForm` → `scheduleFinalEvaluationAnalysisAndPublish` |
| علت COMPLETED زودهنگام | در `submitFinalFormForExternalContext` پس از submit فرم، transaction مستقیماً `evaluationAssignment.status = COMPLETED`، `notifyParticipantsForAssignmentCompleted` و `completeEvaluationCycleIfResolved` را اجرا می‌کرد **بدون** pipeline تحلیل/انتشار. |
| داده برای AI | پس از submit، `buildEvaluationAnalysisInputSnapshot` به فرم `SUBMITTED` (شامل external `submittedByExternalContactId`) و اهداف قفل‌شده نیاز دارد — همان داده‌های مسیر داخلی؛ کافی است. |
| Orchestrator | `scheduleFinalEvaluationAnalysisAndPublish` = `scheduleAssignmentAnalysisPipeline` → `runAndPublishAssignmentAnalysis` → `publishEvaluationResult` → `markAssignmentCompletedAfterFinalResultPublished`. |

---

## 2. طرح اصلاح (پذیرفته‌شده)

1. حذف تکمیل assignment و تکمیل چرخه از transaction خارجی.
2. افزودن guard `isFinalEvaluationResultPublished` (هم‌تراز internal).
3. پس از submit موفق: `scheduleFinalEvaluationAnalysisAndPublish` با `userId` از `grant.createdById` (fallback: اولین COMPANY_ADMIN شرکت).
4. بدون مسیر publish موازی؛ بدون تغییر orchestrator یا مسیر داخلی.

---

## 3. علت ریشه‌ای

پیاده‌سازی قدیمی external final submit فرم را به‌عنوان **پایان ارزیابی** تلقی می‌کرد (complete assignment + cycle)، در حالی که محصول و مسیر داخلی **پایان** را به **انتشار موفق نتیجه نهایی** موکول کرده‌اند. این شکاف باعث می‌شد evaluatee هرگز `resultPublishedAt` / تحلیل منتشرشده دریافت نکند.

---

## 4. منطق قبل و بعد

### قبل (`evaluation-external-final-form.service.js`)

1. Submit فرم → `SUBMITTED`
2. **همان transaction:** assignment → `COMPLETED`
3. notify completed + `completeEvaluationCycleIfResolved`
4. **بدون** `scheduleFinalEvaluationAnalysisAndPublish`

### بعد

1. Submit فرم → `SUBMITTED` + audit
2. assignment **ACTIVE** می‌ماند
3. `resolveExternalFinalAnalysisPipelineUserId(grant)`
4. `scheduleFinalEvaluationAnalysisAndPublish({ companyId, assignmentId, userId })`
5. پس از موفقیت async: `publishEvaluationResult` → `COMPLETED` + اعلان‌ها (همان مسیر داخلی)

---

## 5. فایل‌های تغییرکرده

| فایل | تغییر |
|------|--------|
| `backend/src/modules/evaluations/evaluation-external-final-form.service.js` | حذف complete زودهنگام؛ guard publish؛ schedule orchestrator؛ `resolveExternalFinalAnalysisPipelineUserId` |
| `backend/tests/evaluation-external-final-form-publish.unit.test.js` | **جدید** — external submit، userId resolver، دسترسی evaluatee به نتیجه |
| `backend/tests/evaluation-cycle-final-form-completion.test.js` | هم‌راستا با رفتار واقعی (عدم complete همگام) |

---

## 6. تست‌های اجراشده و نتیجه

```text
cd backend
node --test tests/evaluation-external-final-form-publish.unit.test.js tests/evaluation-cycle-final-form-completion.test.js
```

| تست | نتیجه |
|-----|--------|
| internal final submission does not synchronously complete assignment | pass |
| external final submission does not synchronously complete assignment | pass |
| resolveExternalFinalAnalysisPipelineUserId (grant / fallback) | pass |
| external final submit keeps assignment ACTIVE | pass |
| evaluatee cannot read unpublished result | pass |
| evaluatee receives published snapshot only after publish | pass |

**جمع:** 7 tests, **7 pass**

تست‌های integration کامل pipeline AI (موک provider، publish واقعی DB) در این فاز اضافه نشد؛ idempotency publish در `publishEvaluationResult` (409 `EVALUATION_RESULT_ALREADY_PUBLISHED`) و idempotency synthesis در `evaluation-analysis-agents.service.js` از قبل موجود است.

---

## 7. الزامات Phase 8 — وضعیت

| الزام | وضعیت |
|--------|--------|
| ورود EXTERNAL به pipeline تحلیل نهایی | ✅ |
| انتشار فقط پس از پردازش موفق | ✅ (orchestrator موجود) |
| عدم COMPLETED قبل از publish | ✅ |
| عدم انتشار/تحلیل تکراری بی‌جهت | ✅ (idempotency موجود + forceRetry صریح) |
| شکست AI قابل retry | ✅ بدون تغییر (`sync-analysis-chat` / failure chat) — مسیر external بدون conversationId هم failure chat با `getOrCreateSharedAssignmentAiConversation` |
| سایر relationshipها | ✅ بدون تغییر در `submitFinalForm` |

---

## 8. مشکلات باقی‌مانده

- **Workbench cache (Phase 7 H2):** پس از publish، FE هنوز ممکن است workbench را فوراً invalidate نکند.
- **E2E دستی EXTERNAL:** submit از لینک خارجی → انتظار تحلیل + `resultPublishedAt` برای evaluatee پس از async pipeline.
- **Grant بدون `createdById`:** fallback به COMPANY_ADMIN؛ اگر admin نباشد خطای `EXTERNAL_ANALYSIS_ACTOR_MISSING`.

---

*پایان گزارش Phase 8*