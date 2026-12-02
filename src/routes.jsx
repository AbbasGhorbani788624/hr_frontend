import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { lazy, Suspense } from "react";
import {
  AuthLoadingFallback,
  AuthProvider,
  RequireAuth,
} from "./auth/AuthContext";
import { useAuth } from "./auth/auth-context";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { EmployeeCreatePage } from "./pages/EmployeeCreatePage";
import { UsersPage } from "./pages/UsersPage";
import { DashboardLayout } from "./components/dashboard/DashboardLayout";

const SuperAdminCompaniesPage = lazy(() =>
  import("./pages/SuperAdminCompaniesPage").then((module) => ({
    default: module.SuperAdminCompaniesPage,
  })),
);
const SuperAdminProfilePage = lazy(() =>
  import("./pages/SuperAdminProfilePage").then((module) => ({
    default: module.SuperAdminProfilePage,
  })),
);
const CompetenciesPage = lazy(() =>
  import("./pages/CompetenciesPage").then((module) => ({
    default: module.CompetenciesPage,
  })),
);
const JobsPage = lazy(() =>
  import("./pages/JobsPage").then((module) => ({
    default: module.JobsPage,
  })),
);
const PositionsPage = lazy(() =>
  import("./pages/PositionsPage").then((module) => ({
    default: module.PositionsPage,
  })),
);

function LoginRoute() {
  const { isAuthenticated, isLoading, login, error, clearError } = useAuth();

  if (isLoading) {
    return <AuthLoadingFallback />;
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <LoginPage onLogin={login} authError={error} clearAuthError={clearError} />
  );
}

function DashboardRoute() {
  const { hasAnyRole } = useAuth();

  if (hasAnyRole(["SUPER_ADMIN"])) {
    return <Navigate to="/admin/companies" replace />;
  }

  return (
    <RequireAuth>
      <DashboardLayout>
        <section className="flex min-h-full "></section>
      </DashboardLayout>
    </RequireAuth>
  );
}

function ProfileRoute() {
  const { hasAnyRole } = useAuth();

  if (hasAnyRole(["SUPER_ADMIN"])) {
    return <Navigate to="/admin/profile" replace />;
  }

  return (
    <RequireAuth>
      <DashboardLayout>
        <ProfilePage />
      </DashboardLayout>
    </RequireAuth>
  );
}

function RequireCompanyAdmin({ children }) {
  const { hasAnyRole } = useAuth();

  if (hasAnyRole(["SUPER_ADMIN"])) {
    return <Navigate to="/admin/companies" replace />;
  }

  return (
    <RequireAuth requiredRoles={["COMPANY_ADMIN"]}>
      {children}
    </RequireAuth>
  );
}

function EmployeeCreateRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardLayout>
        <EmployeeCreatePage />
      </DashboardLayout>
    </RequireCompanyAdmin>
  );
}

function UsersRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardLayout>
        <UsersPage />
      </DashboardLayout>
    </RequireCompanyAdmin>
  );
}

function SuperAdminProfileRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]}>
      <Suspense fallback={<AuthLoadingFallback />}>
        <DashboardLayout>
          <SuperAdminProfilePage />
        </DashboardLayout>
      </Suspense>
    </RequireAuth>
  );
}

function SuperAdminCompaniesRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]}>
      <Suspense fallback={<AuthLoadingFallback />}>
        <DashboardLayout>
          <SuperAdminCompaniesPage />
        </DashboardLayout>
      </Suspense>
    </RequireAuth>
  );
}

function CompetenciesRoute() {
  return (
    <RequireCompanyAdmin>
      <Suspense fallback={<AuthLoadingFallback />}>
        <DashboardLayout>
          <CompetenciesPage />
        </DashboardLayout>
      </Suspense>
    </RequireCompanyAdmin>
  );
}

function JobsRoute() {
  return (
    <RequireCompanyAdmin>
      <Suspense fallback={<AuthLoadingFallback />}>
        <DashboardLayout>
          <JobsPage />
        </DashboardLayout>
      </Suspense>
    </RequireCompanyAdmin>
  );
}

function PositionsRoute() {
  return (
    <RequireCompanyAdmin>
      <Suspense fallback={<AuthLoadingFallback />}>
        <DashboardLayout>
          <PositionsPage />
        </DashboardLayout>
      </Suspense>
    </RequireCompanyAdmin>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <DashboardRoute />,
  },
  {
    path: "/login",
    element: <LoginRoute />,
  },
  {
    path: "/profile",
    element: <ProfileRoute />,
  },
  {
    path: "/users",
    element: <UsersRoute />,
  },
  {
    path: "/users/new",
    element: <EmployeeCreateRoute />,
  },
  {
    path: "/admin/companies",
    element: <SuperAdminCompaniesRoute />,
  },
  {
    path: "/admin/profile",
    element: <SuperAdminProfileRoute />,
  },
  {
    path: "/employees/new",
    element: <Navigate to="/users/new" replace />,
  },
  {
    path: "/competencies",
    element: <CompetenciesRoute />,
  },
  {
    path: "/jobs",
    element: <JobsRoute />,
  },
  {
    path: "/positions",
    element: <PositionsRoute />,
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

export function AppRouter() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
