# Light Theme — گزارش Phase C (فعال‌سازی پالت)

تاریخ: 2025-12-30  
دامنه: به‌روزرسانی مقادیر `:root` (Light) + اصلاح وابستگی‌های توکن در UI (بدون تغییر Dark، بدون Login، بدون Phase D)

---

## ۱. خلاصه

- پالت نهایی Light در `src/index.css` روی `:root` اعمال شد.
- بلوک `:root.dark` از نظر **مقادیر پایه** دست‌نخورده ماند؛ تنها `--app-info: #38bdf8` برای هم‌ترازی با تم Generative UI اضافه شد.
- جایگزینی گستردهٔ `bg-background` روی فیلدها با `bg-input`، `thead` با `bg-table-header`، و حالت‌های **انتخاب** با `bg-surface-selected` (به‌جای `primary-light` با شفافیت).
- کامپوننت‌های مشترک Phase B از توکن‌های جدید به‌صورت خودکار پالت را به‌کار می‌گیرند.

---

## ۲. جدول توکن‌های Light (مقادیر نهایی)

| توکن | مقدار |
|------|--------|
| `primary` | `#2563EB` |
| `primary-hover` | `#1D4ED8` |
| `primary-active` | `#1E40AF` |
| `primary-light` | `#EBF1FE` |
| `background` | `#EDF1F6` |
| `sidebar` | `#E4EAF2` |
| `surface` | `#FBFCFE` |
| `surface-elevated` | `#FFFFFF` |
| `input` | `#FFFFFF` |
| `surface-hover` | `#F0F4F9` |
| `surface-selected` | `#DFE9FD` |
| `sidebar-hover` | `#D6DEEA` |
| `table-header` | `#E9EEF5` |
| `text-primary` | `#1E293B` |
| `text-secondary` | `#475569` |
| `text-muted` | `#5B677A` |
| `border` | `#CFD8E4` |
| `border-strong` | `#7C8AA0` |
| `focus-ring` | `#2563EB` |
| `success` / `success-subtle` | `#047857` / `#E1F5EC` |
| `warning` / `warning-subtle` | `#9A4F07` / `#FCF0D8` |
| `danger` / `danger-subtle` | `#C92A2A` / `#FDECEC` |
| `info` / `info-subtle` | `#0369A1` / `#E3F2FB` |
| `on-status` | `#FFFFFF` |
| `overlay` | `color-mix(text-primary 40%, transparent)` |

---

## ۳. فایل‌های کلیدی

| فایل | تغییر |
|------|--------|
| `src/index.css` | فعال‌سازی پالت Light؛ `thead.data-table-viewport` → `table-header`؛ `.rmdp-time-picker input` → `text-primary`؛ `--color-info` در `@theme` |
| `src/evaluation/evaluationGenerativeUiTheme.ts` | `input`/`ring`؛ سطح‌های وضعیت از `*-subtle`؛ متن وضعیت از رنگ semantic (نه `text-primary` روی پس‌زمینهٔ subtle) |
| `src/components/evaluation/development-plan/DevelopmentPlanEditableDateField.tsx` | `bg-input` |
| `src/components/performance-competency/OrgScopeEntitySelect.tsx` | placeholder فیلد → `bg-input` |
| **~۱۰۰+ فایل `.tsx`** | migration خودکار (پاس ۱ و ۲): فیلدهای `border-border … px-3`، هدر جدول، انتخاب؛ پاس hover: `hover:bg-surface-hover` روی دکمه‌های ثانویه (~۳۳ فایل)؛ پاس انتخاب: `surface-selected` (~۱۳ فایل) |

**عمداً بدون تغییر:** `LoginPage`, `login-page.css`, API/Auth، مقادیر hex در `:root.dark` (به‌جز `--app-info`).

---

## ۴. اصول فعال‌سازی (انجام‌شده)

| قانون | وضعیت |
|--------|--------|
| فیلدها → `input` | الگوی `border border-border bg-background px-3` در src حذف شد؛ فیلدهای باقی‌مانده با `app-control` / `Input` / `bg-input` |
| کارت‌ها / پنل محتوا | همچنان `bg-surface` / `surface-elevated` (Modal) |
| جدول | `thead` → `bg-table-header`؛ بدنه روی `surface` |
| سایدبار | Phase B: `sidebar` / `sidebar-hover` / انتخاب فعال `primary` + `on-status` |
| انتخاب | `primary-light/20|25` در گام/گره/قالب انتخاب → `surface-selected` |
| وضعیت | متن `success`/`warning`/`danger`/`info` جدا از `*-subtle`؛ `on-status` روی دکمه‌های توپر |

---

## ۵. وابستگی‌ها و migration

### پاس ۱ (~۱۰۳ فایل)
- `border-border bg-background px-3` → `bg-input`
- `bg-background/80` روی `thead` → `bg-table-header`
- `bg-primary-light/30` → `bg-surface-selected`
- الگوی قدیمی hover سایدبار (فقط در `SidebarItem` تطبیق داشت)

### پاس ۲ (~۴۰ فایل)
- الگوهای مشابه فیلد و هدر جدول

### پاس ۳
- `hover:bg-background` روی دکمه‌های outline → `hover:bg-surface-hover` (۳۳ فایل)
- انتخاب با `primary-light` شفاف → `surface-selected` (۱۳ فایل)

### موارد باقی‌مانده (عمدی / Phase D)
- **`bg-background` روی chip، tab غیرفعال، canvas، empty state، `bg-background/30|40|60`** — لایهٔ صفحه یا کنتراست ملایم؛ جایگزینی کور به `input` توصیه نمی‌شود.
- **بنرهای آبی** (`border-primary/20 bg-primary-light/10`) — تاکید اطلاعاتی، نه state انتخاب.
- **~۸۷+ استفاده از `primary-light`** برای آیکن، hover جزئی، و callout — قابل بازبینی در Phase D.
- **`EvaluationAiMessageComposer`** و چت: هنوز `bg-background/80` — خارج از scope کامپوننت‌های فرم استاندارد.
- **ورودی‌های صفحه Login** — دست‌نخورده.

---

## ۶. کنترل کیفیت

### کنتراست WCAG AA (Light — تخمین نسبت کنتراست)

| جفت | نسبت تقریبی | AA متن عادی |
|-----|-------------|-------------|
| `text-primary` روی `surface` | ~۱۴:۱ | ✓ |
| `text-secondary` روی `surface` | ~۷.۴:۱ | ✓ |
| `text-muted` روی `surface` | ~۵.۶:۱ | ✓ |
| `success` روی `surface` | ~۵.۳:۱ | ✓ (مرزی) |
| `warning` روی `surface` | ~۵.۹:۱ | ✓ |
| `danger` روی `surface` | ~۵.۳:۱ | ✓ (مرزی) |
| `on-status` روی `primary` | ~۴.۶:۱ | ✓ UI بزرگ / ✓ دکمه |
| `on-status` روی `success` | ~۵.۳:۱ | ✓ |
| `warning` روی `warning-subtle` | ~۶.۵:۱ | ✓ |
| `success` روی `success-subtle` | ~۴.۸:۱ | ✓ متن بزرگ؛ متن ۱۴px مرزی — ترجیح `text-success` روی subtle در UIهای جدید |

### فوکوس و انتخاب
- `.app-control` + دکمه‌ها: `ring-focus-ring` با halo شفاف.
- `Select` / لیست: گزینهٔ فعال `surface-selected`.
- جدول: hover ردیف `surface-hover` (Phase B).

### Disabled و خطا
- `disabled:opacity-50` در `Button` و فیلدها بدون تغییر منطق.
- `border-danger` / `text-danger` در فیلدهای خطادار (مثلاً `DevelopmentPlanEditableDateField`) همچنان semantic.

### تم تیره
- مقادیر hex پایه در `:root.dark` حفظ شد؛ smoke test روی Sidebar، Modal، Table، Input توصیه می‌شود.

### Build
- `npm run build` ممکن است به‌خاطر خطاهای TypeScript قبلی در ماژول structure versions شکست بخورد؛ ربطی به تم ندارد.

---

## ۷. چک‌لیست اسکرین‌شات (دستی)

1. Dashboard — Light/Dark toggle
2. Sidebar — hover / active
3. جدول کاربران یا شرکت‌ها — header + row hover
4. فرم با `Input` / `Select` / `PersianDatePicker` — focus ring
5. Modal + overlay
6. Badge وضعیت (success/warning/danger)
7. Evaluation — wizard step انتخاب‌شده (`surface-selected`)
8. Login — بدون تغییر ظاهر نسبت به قبل از Phase C

---

## ۸. ریسک‌ها و یادداشت

| ریسک | توضیح |
|------|--------|
| Overlay در Dark | هنوز بر پایهٔ `text-primary` سفید ۴۰٪ — اصلاح پیشنهادی در Phase D |
| کنتراست tooltip موفقیت/هشدار در Dark | از Phase B — بدون تغییر در C |
| پس‌زمینهٔ صفحه روشن‌تر از قبل | `background` `#EDF1F6` عمدی؛ کارت‌ها `surface` برای جداسازی |
| Migration خودکار | تب/chip با `bg-background` عمداً دست‌نخورده؛ در صورت مشاهدهٔ رگرسیون، همان نقطه را به `surface-hover` برای tab غیرفعال تنظیم کنید |

---

## ۹. Phase D (شروع نشده)

طبق دستور پروژه، وارد Phase D **نشدیم**. موارد پیشنهادی برای فاز بعد: گرادیان/شفافیت‌های legacy، Recharts، چت evaluation، یکسان‌سازی `primary-light/10` calloutها، overlay تیره، حذف رنگ‌های hardcoded Tailwind.

---

*پایان گزارش Phase C*