# Phase 7 — Final Evaluation System Hardening Audit

**تاریخ:** 2026-12-29  
**مبنا:** Phase 5 (TypeScript/Build READY)، Phase 6 (Integration READY WITH WARNINGS)  
**محدوده:** ماژول ارزیابی ۳۶۰ — Backend `backend/src/modules/evaluations/*`، Frontend `frontend/src/evaluation/*` و صفحات مرتبط  
**روش:** Audit صرفاً read-only؛ بدون اجرای build/test در این فاز

---

## 1. Executive Summary

این ممیزی پنج محور باقی‌مانده از Phase 6 را با ردیابی کد از Submit تا Published، invalidation کارتابل، قرارداد نوع‌ها، مسیر TOP_DOWN و pipeline آسنکرون AI تکمیل می‌کند.

**جمع‌بندی:**

| محور | نتیجه کوتاه |
|------|-------------|
| انتشار نتیجه | مسیر اصلی **خودکار** پس از `submitFinalForm` است؛ `publishEvaluationResult` در FE **مصرف‌کننده ندارد**؛ API دستی `POST .../result/publish` برای admin/evaluator در Backend فعال است. |
| Workbench | **Invalidation ناکافی** برای `participation-workbench` پس از اکثر mutationهای تخصیص؛ ریسک UI قدیمی (mitigation: `refetchOnWindowFocus`). |
| Types / Contract | `resultStatus` روی workbench **ارسال می‌شود**؛ کامنت FE نادرست است؛ `goalsWorkflowStatus` از API می‌آید ولی روی `EvaluationAssignment` در TS نیست. |
| TOP_DOWN | `runTopDownFinalEvaluationSynthesisAndPublish` **هیچ call-site ندارد**؛ رفتار واقعی از **orchestrator مشترک** است (عمدی طبق کامنت کد). |
| Async AI | موفق/ناموفق با تحویل چت پوشش دارد؛ **RUNNING** گیرکرده یا **مسیر external بدون publish** ریسک/ناهمسانی جدی است. |

### Verdict

**READY FOR A PILOT CYCLE WITH CONDITIONS**

- برای **یک دوره واقعی** با روابط داخلی (TOP_DOWN، PEER، …) و تکیه بر submit + auto-publish: **قابل اجرا** به‌شرط **چک‌لیست E2E دستی** و آگاهی از شکاف‌های زیر.
- برای **EXTERNAL_CUSTOMER** با انتظار نتیجه/تحلیل منتشرشده برای ارزیابی‌شونده: **هنوز آماده کامل نیست** (ناهمسانی قطعی مسیر external با internal).
- **NOT READY** به‌معنای شکست build یا wiring اشتباه API در مسیر اصلی داخلی **نیست**.

---

## 2. Findings (با اولویت)

اولویت‌ها: **Critical** → **High** → **Medium** → **Low**  
هر مورد: **دسته** = `Bug` | `Technical Debt` | `Product Gap`

---

### Critical

*(هیچ باگ runtime قطعی در مسیر داخلی استاندارد «submit → synthesis → publish → notify» که از کد مستقل از crash فرآیند اثبات شود، در این فاز به‌عنوان Critical ثبت نشد.)*

---

### High

#### H1 — ارسال فرم نهایی **خارجی** تخصیص را COMPLETED می‌کند بدون تحلیل/انتشار نتیجه

| | |
|--|--|
| **دسته** | **Bug** (ناهمسانی منطق تجاری بین مسیر internal و external) |
| **شرح** | پس از `submitFinalForm` داخلی، assignment تا زمان `publishEvaluationResult` معمولاً **ACTIVE** می‌ماند و تکمیل در `markAssignmentCompletedAfterFinalResultPublished` است. مسیر external در همان transaction وضعیت را **COMPLETED** می‌کند و **هیچ** `scheduleFinalEvaluationAnalysisAndPublish` فراخوانی نمی‌شود. |
| **شواهد** | `evaluation-external-final-form.service.js` — `submitFinalFormForExternalContext`: `evaluationAssignment.updateMany` → `status: "COMPLETED"` (حدود 130–137); پایان تابع بدون schedule تحلیل (169–178). مقایسه: `evaluation-final-form.service.js` `submitFinalForm` → `scheduleFinalEvaluationAnalysisAndPublish` (240–245); `evaluation-result.service.js` `publishEvaluationResult` → `markAssignmentCompletedAfterFinalResultPublished` (154–159). |
| **پیشنهاد اصلاح** | هم‌راست‌سازی external با internal: پس از submit خارجی either (الف) همان pipeline تحلیل+انتشار با `userId` سیستمی/ارزیاب داخلی، یا (ب) اگر محصول «بدون AI» است، صریح در UI/مستندات و cartable؛ در هر صورت **نباید** assignment قبل از publish داخلی complete شود مگر تصمیم محصول ثبت شود. |
| **تست E2E** | EXTERNAL_CUSTOMER: submit از `EvaluationExternalPage` → وضعیت assignment، وجود `evaluationResult`، `resultPublishedAt` در workbench evaluatee. |

---

#### H2 — کارتابل participation ممکن است پس از mutationها **کهنه** بماند

| | |
|--|--|
| **دسته** | Technical Debt (UX / cache؛ داده سرور درست) |
| **شرح** | Query `["evaluation", companyId, "participation-workbench"]` فقط در محدوده‌هایی invalidate/refetch می‌شود؛ اکثر mutationهای `EvaluationAssignmentPage` (اهداف، submit نهایی، …) workbench را لمس نمی‌کنند. |
| **شواهد** | `useEvaluationParticipationWorkbench.ts`: فقط `refetchOnWindowFocus: true`. Invalidate workbench: `DevelopmentPlanWorkspace.tsx` `invalidate()` (~64–73); `EvaluationAssignmentInitialAiSection.tsx` `extraInvalidateQueryKeys` (~669–671). **بدون** workbench: `EvaluationAssignmentPage.tsx` invalidations (~364–579); `EvaluationAssignmentEndAiSection.tsx` `extraInvalidateQueryKeys` (~392–396) — فقط finalForm/selfAssessment/result. |
| **پیشنهاد اصلاح** | Helper مشترک `invalidateParticipationWorkbench(companyId)` و فراخوانی پس از: submit goals، approve، submit final، publish موفق (یا invalidate result)، تغییرات dev plan. یا `staleTime: 0` + refetch هنگام focus روی `EvaluationParticipationPage`. |
| **تست E2E** | Submit نهایی → بازگشت فوری به `/evaluation/participation` بدون تعویض تب — برچسب `resultStatus` / «منتشرشده». |

---

#### H3 — امکان **Pending طولانی** اگر `evaluationAiRun` در وضعیت RUNNING گیر کند

| | |
|--|--|
| **دسته** | Technical Debt / ریسک عملیاتی (سناریوی crash یا kill پروسس) |
| **شرح** | `runEvaluationAnalysisAgent`: اگر run با `status === "RUNNING"` باشد و `forceRetry` نباشد، خطای `ANALYSIS_ALREADY_RUNNING` (409). `ensureFinalEvaluationAnalysisChatDelivered` در نبود PUBLISHED و نبود FAILED، `phase: "pending"` برمی‌گرداند. FE هر ۸ ثانیه sync می‌کند تا delivered/failure_notified. |
| **شواهد** | `evaluation-analysis-agents.service.js` ~150–151، timeout provider ~120s (`REQUEST_TIMEOUT_MS` ~9). `evaluation-analysis-orchestrator.service.js` `ensureFinalEvaluationAnalysisChatDelivered` ~189–203. `EvaluationAssignmentSharedAiChat.tsx` ~326–354 (interval 8000). `EvaluationAssignmentPage.tsx` `resultQuery.refetchInterval` 4000 تا PUBLISHED (~309–325). |
| **پیشنهاد اصلاح** | Job reconciliation: RUNNING قدیمی‌تر از N دقیقه → FAILED؛ یا auto `forceRetry` در ensure/sync پس از TTL؛ نمایش UI صریح «گیر کرده — تماس پشتیبانی» پس از آستانه زمانی. |
| **تست E2E** | شبیه‌سازی قطع سرور میان تحلیل؛ retry دستی؛ بررسی عدم pending بی‌نهایت. |

---

### Medium

#### M1 — `publishEvaluationResult` / `runEvaluationAnalysis` / `getEvaluationAnalysis` در Frontend **بدون مصرف‌کننده**

| | |
|--|--|
| **دسته** | Product Gap + Technical Debt |
| **شرح** | انتشار در UI از pipeline پس از submit و `syncEvaluationFinalAnalysisChat({ forceRetry })` انجام می‌شود، نه از دکمهٔ جداگانه publish. |
| **شواهد** | `frontend/src/evaluation/api.ts` — `publishEvaluationResult` (~1864)، `runEvaluationAnalysis` (~1825)، `getEvaluationAnalysis` (~1844); جستجوی repo: تنها تعریف در `api.ts`. Backend: `publishAssignmentEvaluationResult` (~1142–1162)، `runAssignmentAnalysis` pipeline **بدون** publish (~1087–1093)؛ publish فقط در `runAndPublishAssignmentAnalysis` (~77–87). |
| **پیشنهاد** | (الف) حذف/تگ `@deprecated` clientهای مرده؛ (ب) یا UI admin «انتشار دستی پیش‌نویس» با `POST .../result/publish` پس از `analysis/run` برای ops. |
| **تست E2E** | Ops: draft وجود دارد، publish دستی با Postman — evaluatee فقط پس از publish ببیند. |

#### M2 — `goalsWorkflowStatus` در API هست، در `EvaluationAssignment` TypeScript نیست

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | `evaluation.serialization.js` `mapAssignment` ~47; `frontend/src/evaluation/api.ts` `EvaluationAssignment` ~85–128 (فاقد فیلد); استفاده runtime در `participationActionPolicy.ts` `ParticipationGoalsFields` ~33–40. |
| **پیشنهاد** | افزودن `goalsWorkflowStatus?` به `EvaluationAssignment` با enum هم‌تراز Backend. |

#### M3 — کامنت نادرست `resultStatus` روی workbench

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | `api.ts` `ParticipationCartableMeta` کامنت ~322–323؛ `evaluation-participation-workbench.service.js` ~210–211 set `resultStatus`. |
| **پیشنهاد** | اصلاح کامنت/نوع؛ optional بودن را فقط برای listهایی که enrichment ندارند نگه دارید. |

#### M4 — `developmentPlanApi.ts` بدون `ApiEnvelope<{ success: true; data: T }>`

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | `developmentPlanApi.ts` ~114–118 `{ data: T }`؛ controllers همچنان `{ success, data }` می‌فرستند. |
| **پیشنهاد** | یکسان‌سازی با `ApiEnvelope` در `api.ts`. |

#### M5 — صف admin goal approvals جدا از workbench invalidate نمی‌شود از صفحه تخصیص

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | Query `["evaluation", companyId, "participation-admin-goal-approvals"]` در `useAdminGoalApprovalsQueue.ts`؛ بدون invalidate از `EvaluationAssignmentPage` پس از approve evaluator. |
| **پیشنهاد** | Invalidate queue پس از submit/approve اهداف. |

---

### Low

#### L1 — `runTopDownFinalEvaluationSynthesisAndPublish` مرده؛ export گمراه‌کننده در tail فایل TOP_DOWN

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | تابع ~63–181 در `evaluation-top-down-final-result.service.js`؛ `grep` backend: هیچ import به جز تعریف. خط ~183 re-export orchestrator با نام TOP_DOWN. کامنت orchestrator ~160–161: «جایگزین مسیر جداگانه TOP_DOWN». |
| **پیشنهاد** | حذف یا deprecate تابع unused؛ یک نام export. |

#### L2 — `getEvaluationParticipationAssignments` در FE بدون استفاده

| | |
|--|--|
| **دسته** | Technical Debt |
| **شواهد** | `api.ts` ~763–767؛ UI فقط `getEvaluationParticipationWorkbench`. |

#### L3 — `POST .../analysis/run` فقط **پیش‌نویس** می‌سازد، publish نمی‌کند

| | |
|--|--|
| **دسته** | Product Gap (مستندات API-REFERENCE با ops) |
| **شواهد** | `evaluation.controller.js` `runAssignmentAnalysis` → `runAssignmentAnalysisPipeline` بدون `publishEvaluationResult`. |

---

## 3. تحلیل تفصیلی بر اساس محورهای درخواستی

### 3.1 Final Result Publishing

**مسیر واقعی (داخلی، پس از `POST .../final-form/submit`):**

```mermaid
sequenceDiagram
  participant UI as Frontend
  participant API as submitFinalForm
  participant Sched as scheduleAssignmentAnalysisPipeline
  participant Pipe as runAndPublishAssignmentAnalysis
  participant Pub as publishEvaluationResult
  participant Chat as deliverFinalEvaluationAnalysisToChat

  UI->>API: submit responses
  API->>API: form status SUBMITTED
  API->>Sched: setImmediate (no await)
  Sched->>Pipe: SYNTHESIS + upsertDraft
  Pipe->>Pub: status PUBLISHED + snapshot
  Pub->>Pub: markAssignmentCompletedAfterFinalResultPublished
  Sched->>Chat: success path
  Note over Sched,Chat: on error: deliverFinalEvaluationAnalysisFailureToChat
```

| مرحله | فایل / تابع |
|--------|-------------|
| Submit | `evaluation-final-form.service.js` → `submitFinalForm` |
| Schedule | `evaluation-analysis-orchestrator.service.js` → `scheduleFinalEvaluationAnalysisAndPublish` (= `scheduleAssignmentAnalysisPipeline`) |
| Draft + synthesis | `runAssignmentAnalysisPipeline` |
| Publish | `runAndPublishAssignmentAnalysis` → `publishEvaluationResult` |
| تکمیل assignment | `evaluation-final-publish-completion.service.js` → `markAssignmentCompletedAfterFinalResultPublished` |
| چت | `evaluation-final-result-chat.service.js` → `deliverFinalEvaluationAnalysisToChat` / `Failure` |

**چرا `publishEvaluationResult` در Frontend استفاده نشده؟**  
انتشار **عمداً server-driven** پس از submit (و retry از `syncEvaluationFinalAnalysisChat`) است. Client wrapper در `api.ts` برای سناریوی دستی ops باقی مانده؛ هیچ component آن را import نمی‌کند.

**اعتبار انتشار خودکار Backend:**  
برای مسیر داخلی، `runAndPublishAssignmentAnalysis` پیش از publish وجود `executiveSummary`/`summary` را چک می‌کند (~80–82 orchestrator). `publishEvaluationResult` پیش‌نویس synthesis و idempotency انتشار مجدد (409) را enforce می‌کند (~111–116 `evaluation-result.service.js`).

**دسترسی نقش‌ها (نتیجه):**

| نقش | قبل از PUBLISHED | بعد از PUBLISHED |
|-----|------------------|------------------|
| Company admin | `view: "full"` (شامل draft) | full |
| Evaluator | `view: "full"` | full |
| Evaluatee | `view: "pending"` → API `data: null` | `view: "published"` → فقط `publishedSnapshot` + metadata |
| سایر | 403 | 403 |

شواهد: `evaluation-result.authorization.js` `assertCanReadEvaluationResult` ~46–72؛ `mapEvaluationResultForViewer` ~164–177.

**انتشار دستی:** `POST .../result/publish` — `assertCanPublishEvaluationResult` (admin یا evaluator همان تخصیص) ~75–101.

**UI evaluator:** `resolveVisibleEvaluationSnapshot` در `EvaluationAssignmentPage.tsx` می‌تواند از `draftSnapshot` پیش‌نمایش بسازد (~2068–2081) — هم‌خوان با `view: "full"` API.

---

### 3.2 Workbench Synchronization

**فیلدهای کارتابل (منبع حقیقت پس از fetch):**  
`mapParticipationCartableFields` — goalCounts، finalFormStatus، resultStatus، resultPublishedAt (evaluatee+published)، developmentPlan* (`evaluation-participation-cartable-enrichment.js` ~109–152).

**Mutationهای مؤثر (نمونه):**

| عمل | اثر روی کارتابل | Invalidate workbench در FE؟ |
|-----|------------------|----------------------------|
| اهداف / توافق | goalsWorkflowStatus، goalCounts | خیر (صفحه تخصیص) |
| Submit final | finalFormStatus؛ پس از publish → result* | خیر |
| Self-assessment (چت) | selfAssessmentDisplayStatus | بله (InitialAiSection) |
| Dev plan | developmentPlanStatus | بله (DevelopmentPlanWorkspace) |

**راه‌حل مناسب:** centralized invalidation (بند H2).

---

### 3.3 API Contract and Types

| فیلد | Backend (`mapAssignment` / workbench) | Frontend type | وضعیت |
|------|----------------------------------------|---------------|--------|
| `goalsWorkflowStatus` | بله (~47 serialization) | فقط `EvaluationGoalsAgreementStatus` / policy partial | **ناقص روی `EvaluationAssignment`** |
| `resultStatus` | workbench بله (~211) | `ParticipationCartableMeta` optional؛ کامنت غلط | **مستندات اشتباه** |
| `resultPublishedAt` | evaluatee + PUBLISHED only | documented در `api.ts` ~320–321 | **هم‌خوان** |
| `phases`, `phaseTimeline`, … | enrich paths | `EvaluationAssignment` post-Phase5 | **هم‌خوان** |
| `EvaluationResult` | `mapEvaluationResult` ~220–232 | `api.ts` ~693–707 | **هم‌خوان** (evaluatee ممکن است null از API) |
| `approve` → `locked` | `evaluation-goal-agreement.service.js` | `approveEvaluationGoals` type ~1353 | **هم‌خوان** |
| Dev plan API envelope | `{ success, data }` | `{ data: T }` only | **نوع ضعیف** |

**Client functions بدون مصرف‌کننده:** `getEvaluationParticipationAssignments`, `publishEvaluationResult`, `runEvaluationAnalysis`, `getEvaluationAnalysis`.

---

### 3.4 TOP_DOWN Final Analysis

**مسیر واقعی اجرا (همه relationships از جمله TOP_DOWN):**

1. `submitFinalForm` (مگر `skipTopDownAutoResultSchedule: true` از چت inline) → `scheduleFinalEvaluationAnalysisAndPublish`.
2. همان `runAndPublishAssignmentAnalysis` که برای PEER و غیره استفاده می‌شود.
3. Payload چت پس از publish: `buildFinalAnalysisChatPayloadFromPublishedResult` — شامل `buildFinalGoalEvaluationGenerativePayload` برای همه (~109–148 `evaluation-final-result-chat.service.js`).

**چرا `runTopDownFinalEvaluationSynthesisAndPublish` استفاده نمی‌شود؟**  
هیچ import در codebase؛ orchestrator صریحاً مسیر واحد اعلام کرده (`evaluation-analysis-orchestrator.service.js` ~160–161). تابع TOP_DOWN تفاوت‌های تاریخی: audit `TOP_DOWN_AUTO_PUBLISH`، فراخوانی مستقیم publish بدون `deliverFinalEvaluationAnalysisToChat` در همان تابع — **جایگزین شده** توسط orchestrator + chat delivery.

**آیا تفاوت رفتاری TOP_DOWN حفظ شده؟**

| مورد | مسیر قدیمی (unused) | مسیر فعلی |
|------|---------------------|-----------|
| Synthesis agent | SYNTHESIS_REPORT | همان |
| Publish | بله | بله |
| Generative blocks در چت | `buildChatPayloadFromReport` | پس از publish از snapshot + form schema |
| submit از چت | N/A | `skipTopDownAutoResultSchedule: true` سپس schedule از AI message با `conversationId` |

**تفاوت submit چت vs فرم کلاسیک:** هر دو در نهایت orchestrator را صدا می‌زنند؛ چت `conversationId` به schedule می‌دهد (`evaluation-assignment-ai-message.service.js` ~804–810).

---

### 3.5 Async AI Pipeline

| حالت | رفتار Backend | رفتار Frontend |
|------|---------------|----------------|
| موفق | Draft → publish → notify evaluatee؛ chat delivered | Poll result 4s؛ chat sync 8s؛ retry toast |
| شکست provider | `markEvaluationAiRunFailed` در `generateEvaluationDomainStructuredOutput` (~21–26)؛ pipeline catch → failure chat | پیام خطا + دکمه retry (`syncEvaluationFinalAnalysisChat` forceRetry) |
| Timeout | ~120s در analysis agent | همان مسیر شکست |
| Idempotency | `buildAnalysisIdempotencyKey` + hash input | retry با `forceRetry: true` run جدید |
| Submit فرم | **همیشه موفق** اگر validation OK؛ تحلیل جداگانه | `finalAnalysisAwaiting` تا پیام success/failure در چت |

**تأثیر شکست AI بر assignment:**  
فرم **SUBMITTED** می‌ماند؛ نتیجه بدون publish یا در DRAFT؛ assignment **ACTIVE** (مسیر داخلی) تا publish موفق — external استثنا (H1).

**Retry:**  
`retryFinalEvaluationAnalysisAndChat` — publish مجدد + جایگزینی پیام failure (~119–157 orchestrator). FE: `EvaluationAssignmentSharedAiChat.tsx` ~272–311. Publish retry نیاز به `assertCanPublishEvaluationResult` (~1049–1055 controller).

**گیرکردن دائمی Pending:** ریسک H3 (RUNNING بدون TTL).

---

## 4. چک‌لیست تست دستی E2E

- [ ] فعال‌سازی چرخه DRAFT → ACTIVE با readiness
- [ ] تخصیص TOP_DOWN: اهداف → قفل → خودارزیابی → FINAL توسط evaluatee → submit
- [ ] تخصیص PEER: FINAL توسط evaluator → submit
- [ ] پس از submit: ظاهر شدن تحلیل در چت (marker «تحلیل نهایی ارزیابی») ≤ چند دقیقه
- [ ] evaluatee: `GET result` قبل از publish = null؛ بعد = publishedSnapshot only
- [ ] evaluator/admin: پیش‌نویس/منتشر در تب END؛ polling متوقف پس از PUBLISHED
- [ ] شکست AI: پیام failure + retry موفق
- [ ] بازگشت فوری به participation پس از publish — به‌روز بودن `resultStatus` / تاریخ انتشار
- [ ] کارتابل admin: queue تأیید اهداف پس از submit evaluator
- [ ] برنامه توسعه پس از publish
- [ ] **EXTERNAL_CUSTOMER:** submit لینک خارجی — انتظار محصول vs وضعیت COMPLETED بدون result (H1)
- [ ] Ops (اختیاری): `analysis/run` سپس `result/publish` با Postman

---

## 5. Verdict نهایی — آمادگی دوره واقعی

| سؤال | پاسخ |
|------|------|
| آیا سیستم برای **یک دوره ارزیابی واقعی (شرکت داخلی، روابط استاندارد)** آماده است؟ | **بله، با شرط** اجرای چک‌لیست E2E و پذیرش H2/H3 (کارتابل کهنه، pending نادر) |
| آیا برای **همه روش‌ها از جمله external با نتیجه منتشرشده** آماده است؟ | **خیر تا رفع H1** یا تأیید صریح محصول که external بدون AI/نتیجه است |
| Bug قطعی در مسیر داخلی publish؟ | **ثبت نشد**؛ ناسازگانی **قطعی external vs internal** (H1) |
| Technical Debt قابل تحمل برای pilot؟ | Types (M2–M4)، dead code (L1–L2)، invalidation (H2) |

**Verdict رسمی:** **READY FOR A PILOT CYCLE WITH CONDITIONS**

---

## 6. مراجع فازهای قبل

- `docs/comprehensive-system-audit-phase-5-typescript-build-report.md` (در صورت وجود در repo)
- گزارش Phase 6 integration (تحلیل مکالمه / پیش‌نویس؛ فایل `comprehensive-system-audit-phase-6-integration-report.md` در زمان این audit روی دیسک یافت نشد)

---

*پایان گزارش Phase 7 — فقط مستندسازی؛ بدون تغییر سورس.*