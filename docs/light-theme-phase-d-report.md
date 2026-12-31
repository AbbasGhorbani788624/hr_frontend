# Light Theme — گزارش Phase D (صفحات تخصصی)

تاریخ: 2025-12-30  
دامنه: یکپارچه‌سازی Presentation با Design System (بدون تغییر API/منطق، بدون Phase E)

---

## ۱. خلاصه

Phase D سه حوزه را هدف گرفت: **داشبورد/مدیریت**، **ساختار سازمانی**، **ارزیابی و AI**. تمرکز روی جایگزینی رنگ‌های hardcoded، نمودارهای خوانا، تمایز نقش‌ها از وضعیت سیستم، و چت AI **توپر ولی دارای هویت** (یک هالهٔ برند بالای صفحه، بدون blur/گرادیان اضافی).

---

## ۲. بخش اول — داشبورد و مدیریت

| کامپوننت | تغییرات |
|----------|---------|
| **ProfileCompletionDashboard** | پالت emerald/blue/violet → `success` / `info` / `primary` (subtle + progress)؛ هشدار جزئی → `warning`؛ hover کاشی → `surface-selected` |
| **SuperAdminDashboardPage** | آیکن StatCard → `*-subtle`؛ نقش Company Admin → tone `info` (جدا از warning وضعیت غیرفعال)؛ Recharts: tooltip/محور/grid از `rechartsAppTheme` |
| **ChartRenderer** (Generative UI) | Tooltip/Legend/محور/grid هماهنگ؛ pie حداکثر ۴ رنگ؛ سری‌ها از پالت محدود primary/success/info/warning |
| **ExpectationsVersionBar** | پس‌زمینه → `surface`؛ متن amber → `warning`؛ دکمه اعمال → `on-status` |
| **GoalDetailDrawer** | هشدار معیار کیفی → `warning-subtle` + `text-warning` |
| **JobGradesSetupPanel** | لیست → `surface`؛ دکمه‌ها `on-status` / `surface-hover`؛ خطا → `warning-subtle` |

### فایل کمکی جدید
- `src/lib/rechartsAppTheme.ts` — tooltip (`surface-elevated`)، tick (`text-muted`)، grid (`border`)

---

## ۳. بخش دوم — ساختار سازمانی

| کامپوننت | تغییرات |
|----------|---------|
| **StructureFlowStepper** | گام فعال draft → `surface-selected` (live از قبل) |
| **OrgPlacementFlowNode** | گره عادی `surface`؛ فوکال → `surface-selected`؛ هندل‌ها → `border-strong` |
| **OrgPlacementFlowCanvas** | canvas `background`؛ `defaultEdgeOptions.stroke` → `border-strong` |
| **OrgStructureOverviewPanel** | تب‌ها: فعال `primary`+`on-status`؛ غیرفعال `surface`/`surface-hover`؛ Stat → `surface` |
| **VersionDiffDisplay** → **VersionCompareView** | حذف hex تیرهٔ ثابت (`#0F2229`, `#142630`, …) → `table-header` / `surface` / `surface-hover` / `background` / `input`؛ حذف → `danger-subtle` + `text-danger` (جدا از warning انتقال واحد) |

---

## ۴. بخش سوم — ارزیابی و هوش مصنوعی

| کامپوننت | تغییرات |
|----------|---------|
| **evaluationChatRoleChrome.ts** (جدید) | نقش‌ها: EVALUATEE=`info`، EVALUATOR=`success`، AI=`surface-elevated`+`primary-light` |
| **EvaluationAiChatMessageBubble** | sky/teal/slate → chrome مشترک |
| **TimelineBlock** (۳ فایل) | همان تمایز نقش |
| **FullscreenChatShell** | header توپر `bg-surface`، بدون blur |
| **EvaluationAiMessageComposer** | بدون blur؛ textarea `bg-input`؛ دکمه `on-status` |
| **index.css** (immersive) | یک radial بالای صفحه؛ حذف خطوط تکراری `::after`؛ composer توپر؛ CTA با `primary-light` |
| **ChatInput / ChatHeader** | بدون gradient/blur؛ composer `surface-elevated` |
| **ChatMessage** + **ai-studio.css** | تم Generative UI هم‌تراز با subtle tokens؛ حباب assistant توپر |
| **evaluationGenerativeUiTheme** | chart3 → `info`؛ subtle surfaces (از Phase C) |

---

## ۵. قواعد رعایت‌شده

| قاعده | وضعیت |
|--------|--------|
| Dark Theme حفظ شود | توکن‌های semantic + `dark:` در chrome نقش‌ها؛ compare view دیگر hex ثابت ندارد |
| فقط Presentation | بدون تغییر API، state، یا رفتار تعاملی |
| هویت بخش‌ها | شخص/شغل/پست در داشبورد؛ نقش‌های چت؛ گره فوکال ساختار |
| چت سادهٔ سفید بی‌روح نشود | هالهٔ برند بالا + رنگ نقش + CTA `primary-light` |

---

## ۶. کنترل کیفیت (توصیهٔ دستی)

1. Super Admin — دو نمودار روند (tooltip روشن)
2. پروفایل — سه گروه رنگی تکمیل
3. نقشه سازمانی — canvas + انتخاب گره
4. مقایسه نسخه — Light و Dark
5. چت ارزیابی تمام‌صفحه — header/composer توپر، سه نوع حباب
6. AI Studio — ChatInput بدون شیشهٔ blur

---

## ۷. خارج از Scope (Phase E)

- صفحات ارزیابی باقی‌مانده با `primary-light/10` callout
- orbit/star تزئینی evaluation (انیمیشن)
- یکپارچه‌سازی کامل تمام Recharts خارج از فایل‌های بالا

---

*پایان گزارش Phase D — Phase E شروع نشده است.*