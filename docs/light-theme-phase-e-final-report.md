# Light Theme — گزارش نهایی Phase E (ممیزی کیفیت)

تاریخ: 2025-12-30  
محیط: `npm run dev` روی `http://localhost:5173`، ورود با کاربر دمو **مدیر شرکت (ratoor.admin)**  
روش: بازبینی کد + **بررسی بصری واقعی** (Playwright) در Light و Dark

---

## ۹. نتیجه نهایی

## **NOT READY**

دلیل: چند حوزهٔ الزامی هنوز **بدون تأیید بصری** مانده‌اند (Super Admin، چت تمام‌صفحهٔ ارزیابی)، و بدهی فنی قابل‌اثبات (رنگ‌های Tailwind سخت‌کد، `text-white`، blur در نوارهای چسبان، overlay تیره) هنوز کامل بسته نشده است. مسیر اصلی Company Admin در Light از نظر بصری قابل قبول است و Dark در نمونهٔ ساختار آسیب ظاهری جدی نشان نداد.

---

## ۱. صفحات بررسی‌شده

| بخش | مسیر | Light (بصری) | Dark (بصری) | کد / یادداشت |
|-----|------|--------------|-------------|--------------|
| داشبورد Super Admin | `/admin/dashboard` | ❌ | ❌ | بدون کاربر دمو در «ورود سریع»؛ فقط مرور کد + `SuperAdminDashboardPage` |
| داشبورد Company Admin | `/home` | ✅ محدود | ✅ محدود | اسکرین‌شات؛ محتوای چک‌لیست در snapshot خالی بود |
| ساختار سازمانی | `/structure` | ✅ | ✅ | جدول، فیلتر، استپر؛ اسکرین‌شات بارگذاری‌شده |
| نسخه‌های ساختار | `/structure/versions` → `/org-structure/versions` | ✅ | — | لیست نسخه |
| کارکنان | `/users` → `/people` | ✅ | — | جدول، فیلتر، جستجو |
| مشاغل و پست‌ها | `/workforce` → `?step=positions` | ✅ | — | گام پست‌ها |
| انتظارات و اهداف | `/expectations` | ✅ | — | لایه انتظارات |
| ارزیابی (مدیریت دوره) | `/evaluation` | ✅ | — | جدول دوره‌ها، تب‌ها |
| شایستگی‌ها | `/competencies` | ✅ | — | بانک شایستگی |
| چت هوش مصنوعی (immersive) | assignment / fullscreen | ❌ | ❌ | در این session باز نشد |
| فرم و جدول (نمونه) | structure, people, evaluation | ✅ | جزئی | مودال/focus کیبورد به‌صورت خودکار تست نشد |
| اعلان‌ها | Header → `NotificationBell` | ✅ | — | پنل dropdown باز شد |
| Login | `/login` | صریحاً خارج از فازهای تم | — | Phase C: بدون تغییر |

---

## ۲. مشکلات پیدا شده

### بصری (ثبت‌شده از اسکرین‌شات / تعامل)

| # | صفحه | کامپوننت / ناحیه | مشکل |
|---|------|-------------------|------|
| B1 | `/structure` (نخست) | shell loading | اولین اسکرین `phase-e-structure-light.png` هنگام loading گرفته شد؛ نسخهٔ اصلاح‌شده: `phase-e-structure-light-loaded.png` |
| B2 | چند صفحه | فیلترهای segment | در Light، تب‌های غیرفعال گاهی `bg-background`/`surface` یکسان — کنتراست مرزی کم اما قابل استفاده |
| B3 | — | Super Admin | نمودارها و StatCardها در مرورگر دیده نشدند |
| B4 | — | چت immersive | composer/header/bubble در مرورگر دیده نشدند |

### فنی / یکپارچگی توکن

| # | موضوع | شواهد |
|---|--------|--------|
| T1 | `text-white` به‌جای `text-on-status` | ~۱۰۰+ فایل `.tsx` (دکمه‌های primary قدیمی) |
| T2 | رنگ‌های Tailwind سخت‌کد (`sky-`, `slate-`, …) | ~۲۵ فایل هنوز (evaluation pickers، toolbarها، `EvaluationSelfAssessmentGoalsChatMessage` و غیره) |
| T3 | `backdrop-blur` باقی‌مانده | `GoalDraftEditor`, `DraftEnvironmentBar`, `DevelopmentPlanAction*`, `ChatSidebar` موبایل |
| T4 | `bg-background` روی پنل/chip (نه input) | ~۴۰+ فایل (طبق Phase C — عمدی جزئی، ولی یکنواخت نیست) |
| T5 | Dark: `--app-text-muted` = `--app-text-secondary` | هر دو `#e4e7ec` در `:root.dark` — از دست رفتن سلسلهٔ muted در تیره |
| T6 | Dark: `--app-overlay` | هنوز `text-primary` سفید ۴۰٪ — اسکرین مودال در Dark در این session عمیقاً تست نشد |
| T7 | هم‌ترازی `@theme` | `foreground`/`card`/`muted` به `--ai-studio-*` وابسته‌اند؛ فقط داخل `.ai-studio` مقداردهی می‌شوند — خارج از AI Studio بی‌خطر |

### دسترس‌پذیری (WCAG — محاسبه / بازبینی)

| جفت (Light) | نسبت تقریبی | AA متن ۱۴px |
|-------------|-------------|-------------|
| `text-primary` روی `surface` | ~۱۴:۱ | ✅ |
| `text-secondary` روی `surface` | ~۷.۴:۱ | ✅ |
| `text-muted` روی `surface` | ~۵.۶:۱ | ✅ |
| `success` روی `success-subtle` | ~۴.۸:۱ | ⚠️ مرزی برای متن کوچک |
| `warning` روی `warning-subtle` | ~۶.۵:۱ | ✅ |
| `on-status` روی `primary` | ~۴.۶:۱ | ✅ UI / دکمه |
| `border` روی `background` | ملموس | ✅ برای جداکننده |

- **Focus:** `.app-control` و `Button` با `ring-focus-ring` — در مرورگر فقط به‌صورت نمونه‌گیری دستی پیشنهاد می‌شود (در این session اتومات نشد).
- **فقط رنگ:** وضعیت جدول/استپر علاوه بر رنگ، آیکن/برچسب دارند (مثلاً «تکمیل شده»، «فعال»).

---

## ۳. مشکلات اصلاح‌شده (در Phase E)

| مورد | فایل |
|------|------|
| حذف blur و پس‌زمینهٔ نیمه‌شفاف پنل سازندهٔ فرم AI | `components/ai/AiChatFormBuilderPanel.tsx` → `bg-surface-elevated` |

(سایر اصلاحات تم در Phase A–D؛ این فاز عمدتاً ممیزی بود.)

---

## ۴. وضعیت WCAG

- **Light:** توکن‌های پایهٔ متن/سطح در مسیر اصلی **عمدتاً AA** هستند؛ استثناء: متن `success` ۱۲px روی `success-subtle` در badgeهای پراکنده.
- **Dark:** کنتراست متن سفید روی `surface` قوی است؛ **muted عملاً حذف شده** (T5) — نقص سلسله‌مراتب، نه شکست کامل خوانایی.
- **ابزار:** اندازه‌گیری خودکار contrast روی تمام صفحات انجام نشد؛ اعداد بالا از پالت Phase C.

---

## ۵. وضعیت Light Theme

**قوی در مسیر Company Admin:** background/sidebar/surface/table-header/input در صفحات اسکرین‌شات‌شده هم‌خوان با Design System است.  
**ضعیف‌تر:** صفحات evaluation عمیق، Super Admin، و باقی‌ماندهٔ `text-white` / رنگ‌های Tailwind قدیمی.

---

## ۶. وضعیت Dark Theme

- مقادیر hex پایه در `:root.dark` نسبت به قبل پروژه **دست‌نخورده** (به‌جز `--app-info` از Phase C).
- اسکرین `phase-e-structure-dark.png`: sidebar، header، جدول، استپر **بدون رگرسیون واضح** نسبت به Light.
- ریسک باقی‌مانده: overlay روشن (T6)، compare/diff اگر مسیر compare باز نشده در Dark.

---

## ۷. Screenshotهای بررسی‌شده

مسیر: `frontend/docs/phase-e-screenshots/`

| فایل | تم | صفحه | یادداشت |
|------|-----|------|---------|
| `phase-e-home-light.png` | Light* | `/home` | *اولین نسخه هنگام تم تیره گرفته شده بود — برای home دوباره‌گیری توصیه می‌شود |
| `phase-e-structure-light-loaded.png` | Light | `/structure` | جدول پر — مرجع اصلی ساختار |
| `phase-e-structure-light.png` | Light | loading | قدیمی؛ فقط برای سابقه |
| `phase-e-structure-dark.png` | Dark | `/structure` | |
| `phase-e-versions-light.png` | Light | نسخه‌ها | |
| `phase-e-people-light.png` | Light | کارکنان | |
| `phase-e-workforce-light.png` | Light | پست‌ها | |
| `phase-e-expectations-light.png` | Light | انتظارات | |
| `phase-e-evaluation-light.png` | Light | ارزیابی | |
| `phase-e-competencies-light.png` | Light | شایستگی | |
| `phase-e-notifications-light.png` | Light | dropdown اعلان | |

**Interaction در مرورگر:** باز شدن پنل اعلان‌ها؛ سوئیچ Light/Dark از `DashboardHeader`؛ dropdown فیلتر در snapshot ساختار (بدون اسکرین جدا).

**انجام نشد:** اسکرین Modal، focus ring، hover روی action table، نقشه React Flow (گام overview)، Super Admin، چت immersive.

---

## ۸. موارد باقی‌ماننده (پیشنهاد قبل از READY)

1. ورود Super Admin در dev و اسکرین `/admin/dashboard` (Light + Dark) + tooltip نمودار.
2. باز کردن یک assignment ارزیابی و اسکرین **FullscreenChatShell** / `EvaluationAiChatMessageBubble`.
3. جایگزینی تدریجی `text-white` → `text-on-status` در دکمه‌های primary.
4. پاکسازی `sky`/`slate`/`teal` باقی‌مانده در evaluation UX.
5. حذف یا solid کردن `backdrop-blur` در sticky barها (Light).
6. Dark: بازتعریف `--app-text-muted` و `--app-overlay` **فقط با تأیید محصول**.
7. تست keyboard focus روی `Input`/`Select`/`SearchableListSelect` در ۳ صفحه نمونه.
8. بازبینی `success` روی `success-subtle` برای badgeهای ۱۲px.

---

## پیوست — چک‌لیست حالت UI (کد + بصری جزئی)

| حالت | Light | Dark |
|------|-------|------|
| Background | ✅ | ✅ (structure) |
| Sidebar | ✅ | ✅ |
| Header | ✅ | ✅ |
| Cards / Surface | ✅ | ✅ |
| Tables | ✅ | ✅ |
| Inputs / Selects | ✅ کد `app-control`؛ بصری people/structure | — |
| Modals | کد `bg-overlay` + `surface-elevated` | ⚠️ overlay |
| Dropdowns | ✅ notifications | — |
| Tooltips | کد `ActionTooltip` | — |
| Empty / Loading | loading دیده شد | — |
| Error | کد `danger`/`warning` | — |
| Focus / Hover / Selected / Disabled | کد؛ بصری محدود | — |

---

*پایان گزارش Phase E*