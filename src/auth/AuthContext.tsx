import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { Navigate } from "react-router";
import {
  api,
  getApiErrorMessage,
  prepareForLogout,
  resetSessionExpiry,
  setSessionExpiredHandler,
} from "../lib/api";
import { queryClient } from "../lib/queryClient";
import {
  AuthContext,
  type AuthContextValue,
  type AuthUser,
  useAuth,
} from "./auth-context";

type AuthResponse = {
  data: {
    user: AuthUser;
  };
};

let sessionInitialization: Promise<AuthUser | null> | null = null;

function getCurrentUser() {
  return api
    .get<AuthResponse>("/auth/me")
    .then(({ data }) => data.data.user);
}

function initializeSession() {
  if (!sessionInitialization) {
    sessionInitialization = getCurrentUser().catch((error: unknown) => {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      if (status === 401 || status === 403) {
        return null;
      }

      sessionInitialization = null;
      throw error;
    });
  }

  return sessionInitialization;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setSessionExpiredHandler(() => {
      queryClient.clear();
      setUser(null);
    });

    void initializeSession()
      .then((currentUser) => {
        if (isMounted) {
          setUser(currentUser);
        }
      })
      .catch((initializationError: unknown) => {
        if (isMounted) {
          setError(
            getApiErrorMessage(
              initializationError,
              "بررسی نشست کاربری انجام نشد.",
            ),
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const roles = useMemo(
    () =>
      Array.from(
        new Set(
          user?.companyRoles
            .map(({ role }) => role.code)
            .filter((roleCode) => roleCode.length > 0) ?? [],
        ),
      ),
    [user],
  );

  const login = async (identifier: string, password: string) => {
    setError(null);
    queryClient.clear();
    resetSessionExpiry();
    try {
      await api.post("/auth/login", { identifier, password });
      const currentUser = await getCurrentUser();
      resetSessionExpiry();
      sessionInitialization = Promise.resolve(currentUser);
      setUser(currentUser);
    } catch (loginError) {
      setUser(null);
      setError(
        getApiErrorMessage(loginError, "ورود انجام نشد. لطفاً دوباره تلاش کنید."),
      );
      throw loginError;
    }
  };

  const refreshUser = async () => {
    const currentUser = await getCurrentUser();
    sessionInitialization = Promise.resolve(currentUser);
    setUser(currentUser);
  };

  const logout = async () => {
    setError(null);
    queryClient.clear();
    setUser(null);
    sessionInitialization = null;
    try {
      await prepareForLogout();
      await api.post("/auth/logout");
    } catch (logoutError) {
      setError(
        getApiErrorMessage(
          logoutError,
          "خروج از حساب در سرور انجام نشد؛ نشست محلی پاک شد.",
        ),
      );
    } finally {
      setUser(null);
      sessionInitialization = null;
    }
  };

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: user !== null,
      isLoading,
      user,
      roles,
      error,
      login,
      refreshUser,
      logout,
      clearError: () => setError(null),
      hasAnyRole: (requiredRoles) =>
        requiredRoles.some((requiredRole) => roles.includes(requiredRole)),
    }),
    [error, isLoading, roles, user],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

function AuthLoadingScreen() {
  return (
    <main
      className="flex min-h-dvh items-center justify-center bg-background text-sm text-text-secondary"
      dir="rtl"
      role="status"
    >
      در حال بررسی نشست کاربری...
    </main>
  );
}

export function RequireAuth({
  children,
  requiredRoles,
}: {
  children: ReactNode;
  requiredRoles?: readonly string[];
}) {
  const { isAuthenticated, isLoading, hasAnyRole } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles?.length && !hasAnyRole(requiredRoles)) {
    return (
      <main
        className="flex min-h-dvh items-center justify-center bg-background text-text-primary"
        dir="rtl"
        role="alert"
      >
        شما مجوز دسترسی به این بخش را ندارید.
      </main>
    );
  }

  return children;
}

export function AuthLoadingFallback() {
  return <AuthLoadingScreen />;
}
