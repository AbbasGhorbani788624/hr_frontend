# Light Theme — گزارش Phase A و Phase B

تاریخ: 2025-12-30  
دامنه: زیرساخت توکن + کامپوننت‌های مشترک (بدون فعال‌سازی پالت جدید Light در Phase C)

---

## ۱. فایل‌های تغییرکرده

| فایل | فاز |
|------|-----|
| `src/index.css` | A |
| `src/components/ui/fieldControlStyles.ts` | B (جدید) |
| `src/components/ui/Input.tsx` | B |
| `src/components/ui/Textarea.tsx` | B |
| `src/components/ui/Button.tsx` | B |
| `src/components/ui/Select.tsx` | B |
| `src/components/ui/SearchableListSelect.tsx` | B |
| `src/components/ui/PersianDatePicker.tsx` | B |
| `src/components/ui/Modal.tsx` | B |
| `src/components/ui/tableStyles.ts` | B |
| `src/components/ui/TableActionButton.tsx` | B |
| `src/components/ui/TableActionLink.tsx` | B |
| `src/components/ui/ActionTooltip.tsx` | B |
| `src/components/dashboard/SidebarItem.tsx` | B |
| `src/components/dashboard/DashboardSidebar.tsx` | B |
| `src/components/dashboard/DashboardHeader.tsx` | B |
| `src/components/dashboard/NotificationBell.tsx` | B |

**تغییر نکرده (عمداً):** `LoginPage`, `login-page.css`, منطق Auth/API.

---

## ۲. توکن‌های اضافه‌شده

### CSS (`--app-*` در `:root` و `:root.dark`)

همهٔ توکن‌های **قبلی** (`primary`, `primary-light`, `background`, `surface`, `sidebar`, `text-primary`, `text-secondary`, `border`, `success`, `warning`, `danger`) **بدون تغییر مقدار** باقی ماندند.

| توکن | Light (مقدار / رفتار) | Dark (مقدار / رفتار) |
|------|------------------------|----------------------|
| `primary-hover` | `color-mix(primary 88%, #000)` | همان الگو |
| `primary-active` | `color-mix(primary 76%, #000)` | همان الگو |
| `surface-elevated` | `#ffffff` (= surface فعلی) | `#1e293b` (= surface فعلی) |
| `input` | `#f8fafc` (= background فعلی برای فیلدها) | `#0f172a` (= background فعلی) |
| `surface-hover` | `#f1f5f9` | `#0f172a` |
| `surface-selected` | mix `primary-light` + surface | mix `primary-light` + surface |
| `sidebar-hover` | mix border + sidebar | mix primary + sidebar |
| `table-header` | `#f8fafc` | `#0f172a` |
| `text-muted` | `#64748b` (= secondary فعلی) | `#e4e7ec` (= secondary فعلی) |
| `border-strong` | `#94a3b8` | `#475569` |
| `focus-ring` | `#2563eb` | `#3b82f6` |
| `success-subtle` / `warning-subtle` / `danger-subtle` / `info-subtle` | ۱۲٪ mix با surface | ۱۴٪ mix با surface |
| `on-status` | `#ffffff` | `#ffffff` |
| `overlay` | `text-primary @ 40%` (معادل `bg-text-primary/40` قبلی) | همان (در تیره همچنان سفید ۴۰٪ — عمداً برای عدم تغییر ظاهری) |

### Tailwind (`@theme inline`)

نگاشت‌های `--color-*` برای همهٔ توکن‌های بالا اضافه شد تا کلاس‌هایی مثل `bg-input`, `hover:bg-sidebar-hover`, `text-on-status`, `ring-focus-ring` کار کنند.

### استایل `.app-control` (index.css)

کلاس مشترک برای فیلدها و triggerهای listbox: border، `bg-input`, placeholder با `text-muted`, فوکوس با `focus-ring` و halo شفاف.

قانون سراسری `input:focus { box-shadow: none }` فقط روی `input:not(.app-control)` اعمال می‌شود.

---

## ۳. رفتار کامپوننت‌های اصلاح‌شده

| کامپوننت | تغییر رفتاری |
|----------|----------------|
| **Input / Textarea** | پیش‌فرض `app-control` + ارتفاع/پدینگ؛ فوکوس کیبورد با حلقهٔ واضح |
| **Button** | `primary` → `primary-hover` / `primary-active` + `text-on-status`؛ `secondary` → `surface-hover`؛ focus ring → `focus-ring` |
| **Select** | trigger با `app-control`؛ پنل `surface-elevated`؛ گزینهٔ فعال `surface-selected`؛ hover `surface-hover` |
| **SearchableListSelect** | مشابه Select + جستجو با `Input` |
| **PersianDatePicker** | `app-control` روی input تاریخ؛ دکمهٔ clear → `surface-hover` |
| **Modal** | backdrop `bg-overlay`؛ دیالوگ `surface-elevated`؛ فوکوس بستن |
| **SidebarItem** | فعال: `primary` + `on-status`؛ غیرفعال: hover `sidebar-hover` + `text-primary` (بدون پرش به آبی توپر) |
| **DashboardSidebar** | scrim موبایل `bg-overlay` |
| **DashboardHeader** | فیلدهای حساب با `Input` (فوکوس یکسان)؛ hoverهای منو `surface-hover`؛ دکمه‌های خطر/اصلی `on-status` |
| **NotificationBell** | badge با `bg-danger` + `text-on-status` (حذف hex ثابت) |
| **tableStyles** | hover ردیف/آیکن → `surface-hover` / `bg-input` |
| **TableActionButton/Link** | پس‌زمینهٔ subtle از توکن؛ hover توپر با `text-on-status` |
| **ActionTooltip** | toneهای رنگی → `text-on-status` روی پس‌زمینهٔ توپر |

---

## ۴. حفظ تم تیره

- دوازده متغیر پایهٔ `--app-*` در `:root.dark` **همان hexهای قبلی** هستند.
- `overlay` در تیره همچنان بر پایهٔ `text-primary` (سفید) با ۴۰٪ است → ظاهر مودال/اسکرین سایدبار مثل قبل.
- تغییرات Sidebar در تیره: hover ملایم‌تر (`sidebar-hover`) به‌جای پرش مستقیم به `primary` — **تغییر UX جزئی ولی عمدی** برای هر دو تم.

---

## 5. مشکلات کنتراست (مستند، بدون اصلاح در این فاز)

| مورد | وضعیت |
|------|--------|
| `text-success` / `text-warning` روی `surface` در Light | هنوز در صفحات پراکنده؛ توکن semantic متن وضعیت در Phase C |
| `ActionTooltip` — `warning`/`success` با `text-on-status` سفید | روی `#fbbf24` / `#34d399` در تیره کنتراست حدود ۱.۵–۲.۱؛ در Light روی `#f59e0b` / `#10b981` بهتر است. اصلاح پیشنهادی Phase بعد: `on-status` تیره برای warning یا متن تیره در light |
| `overlay` تیره (سفید ۴۰٪) | شناخته‌شده؛ اصلاح به scrim تیره در Phase بعد با تأیید بصری |
| فیلدهای `bg-background` در ~۹۰+ فایل خارج از این فاز | هنوز بدون `app-control`؛ فوکوس global همچنان خاموش برای آن‌ها |
| Date picker library (`rmdp-time-picker input`) | hex ثابت `#0f172a` در index.css — خارج از scope |

---

## ۶. ریسک‌ها و باقی‌مانده

1. **Input با className سفارشی** که `border`/`bg-background` را override می‌کند ممکن است `app-control` را جزئی بپوشاند — اولویت در merge کلاس Tailwind.
2. **دکمه‌های `Button` با `variant=default`** و کلاس سفارشی `text-white`** — باید تدریجاً به `on-status` یا variant مناسب منتقل شوند.
3. **Phase C** باید `--app-background`, `--app-sidebar`, `--app-surface`, `--app-input` را به پالت جدید ببرد؛ تا آن زمان `input` = `background` عمدی است.
4. **`ring-offset-sidebar`** در SidebarItem — در صورت نبود utility در build، offset ممکن است بی‌اثر باشد (زیان بصری ناچیز).

---

## ۷. نیاز به اسکرین‌شات / بررسی بصری

- [ ] Sidebar روشن/تیره: حالت عادی، hover، active، زیرمنو
- [ ] Modal + scrim در هر دو تم
- [ ] Input/Select/SearchableListSelect: فوکوس Tab، خطا (`aria-invalid` در فرم‌ها — Phase بعد)
- [ ] Table action icon hover (success/warning/danger) در هر دو تم
- [ ] NotificationBell badge روی surface هدر
- [ ] DashboardHeader: فرم حساب و تغییر رمز با فوکوس

---

## ۸. کنترل کیفیت انجام‌شده

- [x] هیچ توکن قدیمی حذف نشده
- [x] مقادیر hex پایهٔ Light/Dark دست‌نخورده
- [x] کامپوننت‌های لیست‌شده به توکن‌های semantic جدید وصل شدند
- [ ] `npm run build`: خطاهای TypeScript از فایل‌های **غیرمرتبط** با این فاز (ساختار سازمانی) — از قبل موجود

Phase C و بعدی اجرا نشد.