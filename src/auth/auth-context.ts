import { createContext, useContext } from "react";

type CompanyRole = {
  companyId: string;
  company: {
    id: string;
    name: string;
  } | null;
  role: {
    id: string;
    code: string;
    name: string;
  };
};

export type AuthUser = {
  id: string;
  username: string;
  email: string | null;
  isActive: boolean;
  person: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
  } | null;
  companyRoles: CompanyRole[];
};

export type AuthContextValue = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  roles: string[];
  error: string | null;
  login: (identifier: string, password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  hasAnyRole: (requiredRoles: readonly string[]) => boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth باید داخل AuthProvider استفاده شود.");
  }

  return context;
}
