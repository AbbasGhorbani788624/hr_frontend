import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _authAbortController?: AbortController;
};

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

let refreshPromise: Promise<void> | null = null;
let sessionExpired = false;
let sessionEnding = false;
let sessionVersion = 0;
let onSessionExpired: (() => void) | null = null;
const protectedRequestControllers = new Set<AbortController>();

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

export function resetSessionExpiry() {
  sessionExpired = false;
  sessionEnding = false;
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return toFarsiNumber(message);
    }

    if (!error.response) {
      return "ارتباط با سرور برقرار نشد. لطفاً اتصال شبکه را بررسی کنید.";
    }

    return fallback;
  }

  return error instanceof Error ? toFarsiNumber(error.message) : fallback;
}

function isAuthEndpoint(url?: string) {
  return /\/auth\/(login|refresh|logout)\/?$/.test(
    (url ?? "").split("?")[0],
  );
}

function releaseRequest(config?: InternalAxiosRequestConfig) {
  const request = config as RetryableRequestConfig | undefined;
  if (!request?._authAbortController) {
    return;
  }

  protectedRequestControllers.delete(request._authAbortController);
  request._authAbortController = undefined;
  request.signal = undefined;
}

export async function prepareForLogout() {
  sessionEnding = true;
  sessionVersion += 1;

  for (const controller of protectedRequestControllers) {
    controller.abort();
  }
  protectedRequestControllers.clear();

  const pendingRefresh = refreshPromise;
  if (pendingRefresh) {
    await pendingRefresh.catch(() => undefined);
  }
}

const SELECTED_COMPANY_STORAGE_KEY = "hr.selectedCompanyId";

api.interceptors.request.use((config) => {
  if (!isAuthEndpoint(config.url) && !config.signal) {
    const controller = new AbortController();
    const request = config as RetryableRequestConfig;
    request._authAbortController = controller;
    request.signal = controller.signal;
    protectedRequestControllers.add(controller);
  }

  if (typeof window !== "undefined") {
    const companyId = window.localStorage.getItem(SELECTED_COMPANY_STORAGE_KEY);
    if (companyId?.trim()) {
      config.headers = config.headers ?? {};
      config.headers["X-Company-Id"] = companyId.trim();
    }
  }

  return config;
});

function expireSession() {
  if (sessionExpired) {
    return;
  }

  sessionExpired = true;
  onSessionExpired?.();
}

api.interceptors.response.use(
  (response) => {
    releaseRequest(response.config);
    return response;
  },
  async (error: AxiosError) => {
    const request = error.config as RetryableRequestConfig | undefined;
    releaseRequest(request);

    if (
      error.response?.status !== 401 ||
      !request ||
      isAuthEndpoint(request.url)
    ) {
      throw error;
    }

    if (sessionEnding) {
      throw error;
    }

    if (request._retry) {
      expireSession();
      throw error;
    }

    request._retry = true;
    const requestSessionVersion = sessionVersion;

    try {
      if (!refreshPromise) {
        refreshPromise = api
          .post("/auth/refresh")
          .then(() => undefined)
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;
      if (requestSessionVersion !== sessionVersion) {
        throw error;
      }

      resetSessionExpiry();
      return await api.request(request);
    } catch (refreshError) {
      const status = axios.isAxiosError(refreshError)
        ? refreshError.response?.status
        : undefined;

      if (status === 401 || status === 403) {
        expireSession();
      }

      throw refreshError;
    }
  },
);
