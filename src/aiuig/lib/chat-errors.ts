const CHAT_ERROR_MESSAGES_BY_CODE: Record<string, string> = {
  AI_SERVICE_NOT_CONFIGURED: "سرویس هوش مصنوعی پیکربندی نشده است.",
  UPSTREAM_AUTHENTICATION_FAILED:
    "احراز هویت سرویس هوش مصنوعی ناموفق بود.",
  RATE_LIMITED:
    "سرویس هوش مصنوعی موقتاً مشغول است. کمی بعد دوباره تلاش کنید.",
  UPSTREAM_TIMEOUT:
    "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
  UPSTREAM_UNAVAILABLE: "سرویس هوش مصنوعی موقتاً در دسترس نیست.",
  INVALID_PROVIDER_RESPONSE:
    "پاسخ دریافتی از سرویس هوش مصنوعی معتبر نیست.",
  UPSTREAM_CONNECTION_FAILURE:
    "ارتباط با سرویس هوش مصنوعی برقرار نشد.",
  CANCELLED: "پاسخ توسط سرویس لغو شد.",
  USER_CANCELLED: "تولید پاسخ متوقف شد.",
  INVALID_MODEL_OUTPUT:
    "پاسخ ساختاریافته‌ی هوش مصنوعی قابل نمایش نبود. می‌توانید دوباره تلاش کنید.",
  UPSTREAM_ERROR: "در سرویس هوش مصنوعی خطایی رخ داد.",
  AI_SERVICE_ERROR: "در سرویس هوش مصنوعی خطایی رخ داد.",
  INTERNAL_ERROR: "عدم جواب دهی سرویس هوش مصنوع لطفا دوباره امتحان کنید.",
  CONVERSATION_NOT_FOUND:
    "گفت‌وگوی موردنظر در دسترس نیست یا دیگر وجود ندارد.",
  CONVERSATION_STREAM_LOCKED:
    "در این گفت‌وگو درخواست دیگری در حال اجرا است. کمی صبر کنید.",
  STREAM_CAPACITY_LIMIT_REACHED:
    "ظرفیت پاسخ‌گویی موقتاً پر است. کمی بعد دوباره تلاش کنید.",
  COMPANY_CONTEXT_REQUIRED:
    "برای استفاده از گفت‌وگو، ابتدا شرکت فعال خود را مشخص کنید.",
  COMPANY_CONTEXT_AMBIGUOUS:
    "شرکت فعال برای این درخواست مشخص نیست. شرکت را دوباره انتخاب کنید.",
  INVALID_IDEMPOTENCY_KEY: "کلید یکتای درخواست جریانی معتبر نیست.",
  DUPLICATE_STREAM_REQUEST: "این درخواست جریانی قبلاً پذیرفته شده است.",
  IDEMPOTENCY_CAPACITY_REACHED:
    "ظرفیت پذیرش درخواست‌های جریانی موقتاً پر است. کمی بعد دوباره تلاش کنید.",
  STREAM_CONNECTION_FAILURE: "اتصال به سرویس گفت‌وگو برقرار نشد.",
  INCOMPLETE_STREAM: "جریان پاسخ پیش از تکمیل پایان یافت.",
  TRUNCATED_STREAM: "پاسخ جریانی ناقص دریافت شد.",
};

/** English API messages (wire format) → Persian user copy */
export const API_ERROR_MESSAGE_TRANSLATIONS: Record<string, string> = {
  "AI returned invalid structured content. Please retry.":
    "ساختار پاسخ هوش مصنوعی معتبر نبود. لطفاً دوباره تلاش کنید.",
  "AI returned an invalid structured response. Please retry.":
    "ساختار پاسخ هوش مصنوعی معتبر نبود. لطفاً دوباره تلاش کنید.",
  "AI service is not configured.":
    "سرویس هوش مصنوعی پیکربندی نشده است.",
  "AI service is not configured. Set ANTHROPIC_API_KEY on the server.":
    "سرویس هوش مصنوعی پیکربندی نشده است.",
  "AI provider is not supported.":
    "ارائه‌دهنده‌ی هوش مصنوعی پشتیبانی نمی‌شود.",
  "AI service authentication failed.":
    "احراز هویت سرویس هوش مصنوعی ناموفق بود.",
  "AI service is temporarily busy. Please retry shortly.":
    "سرویس هوش مصنوعی موقتاً مشغول است. کمی بعد دوباره تلاش کنید.",
  "AI service is temporarily unavailable.":
    "سرویس هوش مصنوعی موقتاً در دسترس نیست.",
  "Configured AI model is unavailable. Check ANTHROPIC_MODEL.":
    "مدل هوش مصنوعی تنظیم‌شده در دسترس نیست.",
  "Configured AI model is unavailable. Check the provider model setting.":
    "مدل هوش مصنوعی تنظیم‌شده در دسترس نیست.",
  "Could not reach AI service.":
    "ارتباط با سرویس هوش مصنوعی برقرار نشد.",
  "AI service error.": "در سرویس هوش مصنوعی خطایی رخ داد.",
  "AI service timed out. Please retry.":
    "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
  "AI request was cancelled.": "پاسخ توسط سرویس لغو شد.",
  "Request body is too large.": "درخواست گفت‌وگو بیش از حد بزرگ است.",
  "Invalid request body.": "ساختار درخواست گفت‌وگو معتبر نیست.",
  "Invalid JSON body.": "ساختار درخواست گفت‌وگو معتبر نیست.",
  "Internal server error.": "عدم جواب دهی سرویس هوش مصنوع لطفا دوباره امتحان کنید.",
  "AI service returned an invalid response.":
    "پاسخ دریافتی از سرویس هوش مصنوعی معتبر نیست.",
  "پاسخ مدل شامل محتوای قابل‌نمایش معتبر نبود.":
    "پاسخ ساختاریافته‌ی هوش مصنوعی قابل نمایش نبود. می‌توانید دوباره تلاش کنید.",
  "This streaming request has already been accepted.":
    "این درخواست جریانی قبلاً پذیرفته شده است.",
  "A valid Idempotency-Key header is required.":
    "کلید یکتای درخواست جریانی معتبر نیست.",
  "The streaming request capacity is temporarily full.":
    "ظرفیت پذیرش درخواست‌های جریانی موقتاً پر است. کمی بعد دوباره تلاش کنید.",
};

const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "درخواست گفت‌وگو معتبر نیست.",
  401: "نشست شما منقضی شده است. دوباره وارد شوید.",
  413: "درخواست گفت‌وگو بیش از حد بزرگ است.",
  429: "سرویس هوش مصنوعی موقتاً مشغول است. کمی بعد دوباره تلاش کنید.",
  502: "سرویس هوش مصنوعی پاسخ معتبری نداد. دوباره تلاش کنید.",
  503: "سرویس هوش مصنوعی در دسترس نیست.",
  504: "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
};

const DEFAULT_CHAT_ERROR_MESSAGE =
  "در دریافت پاسخ از سرویس گفت‌وگو خطایی رخ داد.";

export type ChatErrorPresentation = {
  code?: string;
  message?: string;
  httpStatus?: number;
};

export function getChatErrorMessage({
  code,
  message,
  httpStatus,
}: ChatErrorPresentation = {}): string {
  if (code && CHAT_ERROR_MESSAGES_BY_CODE[code]) {
    return CHAT_ERROR_MESSAGES_BY_CODE[code];
  }
  if (message && API_ERROR_MESSAGE_TRANSLATIONS[message]) {
    return API_ERROR_MESSAGE_TRANSLATIONS[message];
  }
  if (message && /[\u0600-\u06FF]/.test(message)) {
    return message;
  }
  if (httpStatus !== undefined && HTTP_STATUS_MESSAGES[httpStatus]) {
    return HTTP_STATUS_MESSAGES[httpStatus];
  }
  return DEFAULT_CHAT_ERROR_MESSAGE;
}