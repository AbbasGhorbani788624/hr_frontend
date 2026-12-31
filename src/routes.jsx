import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useParams,
} from "react-router";
import { DocumentTitleProvider } from "./navigation/DocumentTitleProvider";
import { lazy } from "react";
import {
  AuthLoadingFallback,
  AuthProvider,
  RequireAuth,
} from "./auth/AuthContext";
import { useAuth } from "./auth/auth-context";
import { hasEmployeeProfile } from "./auth/authEmployee";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { EmployeeCreatePage } from "./pages/EmployeeCreatePage";
import { UsersPage } from "./pages/UsersPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { DashboardLayout } from "./components/dashboard/DashboardLayout";
import { DashboardPageShell } from "./components/dashboard/DashboardPageShell";
import { CompanyProvider } from "./company/CompanyContext";

const SuperAdminCompaniesPage = lazy(() =>
  import("./pages/SuperAdminCompaniesPage").then((module) => ({
    default: module.SuperAdminCompaniesPage,
  })),
);
const SuperAdminCompanyDetailsPage = lazy(() =>
  import("./pages/SuperAdminCompanyDetailsPage").then((module) => ({
    default: module.SuperAdminCompanyDetailsPage,
  })),
);
const SuperAdminUsersPage = lazy(() =>
  import("./pages/SuperAdminUsersPage").then((module) => ({
    default: module.SuperAdminUsersPage,
  })),
);
const SuperAdminAuditLogsPage = lazy(() =>
  import("./pages/SuperAdminAuditLogsPage").then((module) => ({
    default: module.SuperAdminAuditLogsPage,
  })),
);
const SuperAdminSecurityPage = lazy(() =>
  import("./pages/SuperAdminSecurityPage").then((module) => ({
    default: module.SuperAdminSecurityPage,
  })),
);
const SuperAdminDashboardPage = lazy(() =>
  import("./pages/SuperAdminDashboardPage").then((module) => ({
    default: module.SuperAdminDashboardPage,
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
const StructurePage = lazy(() =>
  import("./pages/StructurePage").then((module) => ({
    default: module.StructurePage,
  })),
);
const OrgStructureVersionsPage = lazy(() =>
  import("./pages/OrgStructureVersionsPage").then((module) => ({
    default: module.OrgStructureVersionsPage,
  })),
);
const ExpectationsPage = lazy(() =>
  import("./pages/ExpectationsPage").then((module) => ({
    default: module.ExpectationsPage,
  })),
);
const EvaluationPage = lazy(() =>
  import("./pages/EvaluationPage").then((module) => ({
    default: module.EvaluationPage,
  })),
);
const EvaluationTemplatesPage = lazy(() =>
  import("./pages/EvaluationTemplatesPage").then((module) => ({
    default: module.EvaluationTemplatesPage,
  })),
);
const EvaluationParticipationPage = lazy(() =>
  import("./pages/EvaluationParticipationPage").then((module) => ({
    default: module.EvaluationParticipationPage,
  })),
);
const EvaluationParticipationCyclePage = lazy(() =>
  import("./pages/EvaluationParticipationCyclePage").then((module) => ({
    default: module.EvaluationParticipationCyclePage,
  })),
);
const EvaluationDevelopmentPlanPage = lazy(() =>
  import("./pages/EvaluationDevelopmentPlanPage").then((module) => ({
    default: module.EvaluationDevelopmentPlanPage,
  })),
);
const EvaluationDevelopmentPlanActionPage = lazy(() =>
  import("./pages/EvaluationDevelopmentPlanActionPage").then((module) => ({
    default: module.EvaluationDevelopmentPlanActionPage,
  })),
);
const EvaluationDevelopmentPlanActionsCatalogPage = lazy(() =>
  import("./pages/EvaluationDevelopmentPlanActionsCatalogPage").then((module) => ({
    default: module.EvaluationDevelopmentPlanActionsCatalogPage,
  })),
);
const EvaluationAssignmentPage = lazy(() =>
  import("./pages/EvaluationAssignmentPage").then((module) => ({
    default: module.EvaluationAssignmentPage,
  })),
);
const EvaluationSelfAssessmentAiPage = lazy(() =>
  import("./pages/EvaluationSelfAssessmentAiPage").then((module) => ({
    default: module.EvaluationSelfAssessmentAiPage,
  })),
);
const EvaluationSelfAssessmentEvaluatorChatPage = lazy(() =>
  import("./pages/EvaluationSelfAssessmentEvaluatorChatPage").then((module) => ({
    default: module.EvaluationSelfAssessmentEvaluatorChatPage,
  })),
);
const EvaluationExternalPage = lazy(() =>
  import("./pages/EvaluationExternalPage").then((module) => ({
    default: module.EvaluationExternalPage,
  })),
);
const NotificationsInboxPage = lazy(() =>
  import("./pages/NotificationsInboxPage").then((module) => ({
    default: module.NotificationsInboxPage,
  })),
);
const EmployeeDetailPage = lazy(() =>
  import("./pages/EmployeeDetailPage").then((module) => ({
    default: module.EmployeeDetailPage,
  })),
);
const TenantHomePage = lazy(() =>
  import("./pages/TenantHomePage").then((module) => ({
    default: module.TenantHomePage,
  })),
);
function AuthAwareLoading({ children }) {
  const { isLoading } = useAuth();
  if (isLoading) {
    return <AuthLoadingFallback />;
  }
  return children;
}

function LoginRoute() {
  const { isAuthenticated, isLoading, login, error, clearError, hasAnyRole } =
    useAuth();

  if (isLoading) {
    return <AuthLoadingFallback />;
  }
  if (isAuthenticated) {
    if (hasAnyRole(["SUPER_ADMIN"])) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (hasAnyRole(["COMPANY_ADMIN"])) {
      return <Navigate to="/home" replace />;
    }
    return <Navigate to="/profile" replace />;
  }

  return (
    <LoginPage onLogin={login} authError={error} clearAuthError={clearError} />
  );
}

function DashboardRoute() {
  const { hasAnyRole } = useAuth();

  return (
    <AuthAwareLoading>
      {hasAnyRole(["SUPER_ADMIN"]) ? (
        <Navigate to="/admin/dashboard" replace />
      ) : hasAnyRole(["COMPANY_ADMIN"]) ? (
        <Navigate to="/home" replace />
      ) : (
        <RequireAuth>
          <Navigate to="/profile" replace />
        </RequireAuth>
      )}
    </AuthAwareLoading>
  );
}

function ProfileRoute() {
  const { hasAnyRole, user } = useAuth();

  return (
    <AuthAwareLoading>
      <ProfileRouteContent hasAnyRole={hasAnyRole} user={user} />
    </AuthAwareLoading>
  );
}

function ProfileRouteContent({ hasAnyRole, user }) {
  if (!hasEmployeeProfile(user)) {
    if (hasAnyRole(["SUPER_ADMIN"])) {
      return <Navigate to="/admin/profile" replace />;
    }
    if (hasAnyRole(["COMPANY_ADMIN"])) {
      return <Navigate to="/home" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return (
    <RequireAuth preserveDashboardShell>
      <DashboardLayout>
        <ProfilePage />
      </DashboardLayout>
    </RequireAuth>
  );
}

function RequireCompanyAdmin({ children }) {
  const { hasAnyRole } = useAuth();

  if (hasAnyRole(["SUPER_ADMIN"])) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <RequireAuth requiredRoles={["COMPANY_ADMIN"]} preserveDashboardShell>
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

function TenantHomeRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell loadingMessage="در حال بارگذاری خانه…">
        <TenantHomePage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function NotFoundRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingFallback />;
  }

  if (isAuthenticated) {
    return (
      <RequireAuth preserveDashboardShell>
        <DashboardLayout>
          <NotFoundPage />
        </DashboardLayout>
      </RequireAuth>
    );
  }

  return <Navigate to="/login" replace />;
}

function SuperAdminProfileRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminProfilePage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminCompaniesRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminCompaniesPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminCompanyDetailsRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminCompanyDetailsPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminUsersRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminUsersPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminAuditLogsRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminAuditLogsPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminSecurityRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell>
        <SuperAdminSecurityPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function SuperAdminDashboardRoute() {
  return (
    <RequireAuth requiredRoles={["SUPER_ADMIN"]} preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری داشبورد سامانه…">
        <SuperAdminDashboardPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function CompetenciesRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell>
        <CompetenciesPage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function StructureRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell>
        <StructurePage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function OrgStructureVersionsRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell>
        <OrgStructureVersionsPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function OrganizationRoute() {
  return <Navigate to="/structure?step=units" replace />;
}

function StructureJobDetailRedirect() {
  return <Navigate to="/structure?step=jobs" replace />;
}

function WorkforceRoute() {
  return <Navigate to="/structure?step=positions" replace />;
}

function ExpectationsRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell>
        <ExpectationsPage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function EvaluationRoute() {
  const { hasAnyRole, isLoading, user } = useAuth();
  if (isLoading) {
    return <AuthLoadingFallback />;
  }
  if (hasAnyRole(["SUPER_ADMIN"])) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (!hasAnyRole(["COMPANY_ADMIN"])) {
    return (
      <Navigate
        to={hasEmployeeProfile(user) ? "/evaluation/participation" : "/profile"}
        replace
      />
    );
  }
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell loadingMessage="در حال بارگذاری ارزیابی…">
        <EvaluationPage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function EvaluationTemplatesRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell loadingMessage="در حال بارگذاری قالب‌های ارزیابی…">
        <EvaluationTemplatesPage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function EvaluationParticipationRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری کارتابل ارزیابی…">
        <EvaluationParticipationPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function NotificationsInboxRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری اعلان‌ها…">
        <NotificationsInboxPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationDevelopmentPlanRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری برنامه توسعه…">
        <EvaluationDevelopmentPlanPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationDevelopmentPlanActionRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری جزئیات اقدام…">
        <EvaluationDevelopmentPlanActionPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationDevelopmentPlanActionsCatalogRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری اقدامات و توصیه‌ها…">
        <EvaluationDevelopmentPlanActionsCatalogPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationParticipationCycleRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری دوره مدیریت عملکرد…">
        <EvaluationParticipationCyclePage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationAssignmentRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری اهداف ارزیابی…">
        <EvaluationAssignmentPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationSelfAssessmentAiRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری خودارزیابی…">
        <EvaluationSelfAssessmentAiPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EvaluationSelfAssessmentEvaluatorViewRoute() {
  return (
    <RequireAuth preserveDashboardShell>
      <DashboardPageShell loadingMessage="در حال بارگذاری خودارزیابی…">
        <EvaluationSelfAssessmentEvaluatorChatPage />
      </DashboardPageShell>
    </RequireAuth>
  );
}

function EmployeeDetailRoute() {
  return (
    <RequireCompanyAdmin>
      <DashboardPageShell loadingMessage="در حال بارگذاری پروفایل کارمند…">
        <EmployeeDetailPage />
      </DashboardPageShell>
    </RequireCompanyAdmin>
  );
}

function ProfileCompanyRedirect() {
  return <Navigate to="/profile?section=company" replace />;
}

function EmployeeDetailPeopleRedirect() {
  const { employeeId = "" } = useParams();
  return (
    <Navigate to={`/people/${encodeURIComponent(employeeId)}`} replace />
  );
}

function DocumentTitleLayout() {
  return (
    <DocumentTitleProvider>
      <Outlet />
    </DocumentTitleProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <DocumentTitleLayout />,
    children: [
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
    path: "/notifications",
    element: <NotificationsInboxRoute />,
  },
  {
    path: "/home",
    element: <TenantHomeRoute />,
  },
  {
    path: "/people",
    element: <UsersRoute />,
  },
  {
    path: "/users",
    element: <Navigate to="/people" replace />,
  },
  {
    path: "/employees",
    element: <Navigate to="/people" replace />,
  },
  {
    path: "/people/new",
    element: <EmployeeCreateRoute />,
  },
  {
    path: "/users/new",
    element: <Navigate to="/people/new" replace />,
  },
  {
    path: "/admin/dashboard",
    element: <SuperAdminDashboardRoute />,
  },
  {
    path: "/admin/companies/:companyId",
    element: <SuperAdminCompanyDetailsRoute />,
  },
  {
    path: "/admin/companies",
    element: <SuperAdminCompaniesRoute />,
  },
  {
    path: "/admin/users",
    element: <SuperAdminUsersRoute />,
  },
  {
    path: "/admin/audit-logs",
    element: <SuperAdminAuditLogsRoute />,
  },
  {
    path: "/admin/security",
    element: <SuperAdminSecurityRoute />,
  },
  {
    path: "/admin/profile",
    element: <SuperAdminProfileRoute />,
  },
  {
    path: "/employees/new",
    element: <Navigate to="/people/new" replace />,
  },
  {
    path: "/competencies",
    element: <CompetenciesRoute />,
  },
  {
    path: "/jobs",
    element: <Navigate to="/structure?step=jobs" replace />,
  },
  {
    path: "/jobs/career-paths",
    element: <Navigate to="/structure?step=jobs" replace />,
  },
  {
    path: "/jobs/:jobId",
    element: <StructureJobDetailRedirect />,
  },
  {
    path: "/positions",
    element: <Navigate to="/structure?step=positions" replace />,
  },
  {
    path: "/structure",
    element: <StructureRoute />,
  },
  {
    path: "/structure/versions",
    element: <Navigate to="/org-structure/versions" replace />,
  },
  {
    path: "/org-structure",
    element: <Navigate to="/org-structure/versions" replace />,
  },
  {
    path: "/org-structure/versions",
    element: <OrgStructureVersionsRoute />,
  },
  {
    path: "/organization",
    element: <OrganizationRoute />,
  },
  {
    path: "/workforce",
    element: <WorkforceRoute />,
  },
  {
    path: "/expectations",
    element: <ExpectationsRoute />,
  },
  {
    path: "/evaluation",
    element: <EvaluationRoute />,
  },
  {
    path: "/evaluation/templates",
    element: <EvaluationTemplatesRoute />,
  },
  {
    path: "/evaluation/participation/cycles/:cycleId",
    element: <EvaluationParticipationCycleRoute />,
  },
  {
    path: "/evaluation/participation",
    element: <EvaluationParticipationRoute />,
  },
  {
    path: "/evaluation/participation/development-plan-actions",
    element: <EvaluationDevelopmentPlanActionsCatalogRoute />,
  },
  {
    path: "/evaluation/participation/assignments/:assignmentId/development-plan",
    element: <EvaluationDevelopmentPlanRoute />,
  },
  {
    path: "/evaluation/participation/assignments/:assignmentId/development-plan/actions/:actionId",
    element: <EvaluationDevelopmentPlanActionRoute />,
  },
  {
    path: "/evaluation/assignments/:assignmentId",
    element: <EvaluationAssignmentRoute />,
  },
  {
    path: "/evaluation/assignments/:assignmentId/self-assessment/ai",
    element: <EvaluationSelfAssessmentAiRoute />,
  },
  {
    path: "/evaluation/assignments/:assignmentId/self-assessment/evaluator-view",
    element: <EvaluationSelfAssessmentEvaluatorViewRoute />,
  },
  {
    path: "/evaluation/external/:assignmentId",
    element: <EvaluationExternalPage />,
  },
  {
    path: "/people/:employeeId",
    element: <EmployeeDetailRoute />,
  },
  {
    path: "/employees/:employeeId",
    element: <EmployeeDetailPeopleRedirect />,
  },
  {
    path: "/profile/company",
    element: <ProfileCompanyRedirect />,
  },
  {
    path: "/settings/company",
    element: <ProfileCompanyRedirect />,
  },
  {
    path: "*",
    element: <NotFoundRoute />,
  },
    ],
  },
]);

export function AppRouter() {
  return (
    <AuthProvider>
      <CompanyProvider>
        <RouterProvider router={router} />
      </CompanyProvider>
    </AuthProvider>
  );
}
