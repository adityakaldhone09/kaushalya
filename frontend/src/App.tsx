import { type ComponentType, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AboutPage, HomePage, HowItWorksPage } from '@/pages/public';
import { AdminDashboardPage, DistrictsPage, PredictionsPage, ProgramImpactPage, SkillDemandPage } from '@/pages/operations';
import { TraineeDashboardPage, TraineeGapPage, TraineeJobsPage, TraineeProfilePage, TraineeRecommendationsPage, TraineeSkillsPage, TraineeTrainingPage } from '@/pages/trainee';
import { TraineeAssessmentListPage, TraineeAssessmentHistoryPage, TraineeAssessmentResultPage } from '@/pages/trainee-assessment';
import { AuthPage, EmployerDashboardPage, EmployerJobsPage, InstituteDashboardPage, InstituteProgramsPage } from '@/pages/roles';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { EmailLogsPage } from '@/pages/EmailLogsPage';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AIChatWidget } from '@/components/AIChatWidget';
import { roleDashboard } from '@/lib/auth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

const ADMIN_ROLES = ['GOVERNMENT_ADMIN', 'SUPER_ADMIN'];
const SUPER_ADMIN_ROLES = ['SUPER_ADMIN'];
const TRAINEE_ROLES = ['TRAINEE', 'SUPER_ADMIN'];
const EMPLOYER_ROLES = ['EMPLOYER', 'SUPER_ADMIN'];
const INSTITUTE_ROLES = ['TRAINING_INSTITUTE', 'SUPER_ADMIN'];

function ProtectedRoute({
  path,
  allowedRoles,
  component: Component,
}: {
  path: string;
  allowedRoles: string[];
  component: ComponentType<any>;
}) {
  const { isAuthenticated, user } = useAuth();
  return (
    <Route path={path}>
      {(params) => {
        if (!isAuthenticated || !user) {
          return <Redirect to="/login" />;
        }
        if (!allowedRoles.includes(user.role)) {
          return <Redirect to={roleDashboard(user.role)} />;
        }
        return <Component {...params} />;
      }}
    </Route>
  );
}

function AuthenticatedChatWidget() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return null;
  return <AIChatWidget />;
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/how-it-works" component={HowItWorksPage} />
        <Route path="/login"><AuthPage mode="login" /></Route>
        <Route path="/register"><AuthPage mode="register" /></Route>
        <Route path="/verify-email" component={VerifyEmailPage} />
        <Route path="/forgot-password" component={ForgotPasswordPage} />
        <Route path="/reset-password" component={ResetPasswordPage} />
        <ProtectedRoute path="/admin/dashboard" allowedRoles={ADMIN_ROLES} component={AdminDashboardPage} />
        <ProtectedRoute path="/admin/districts" allowedRoles={ADMIN_ROLES} component={DistrictsPage} />
        <ProtectedRoute path="/admin/skill-demand" allowedRoles={ADMIN_ROLES} component={SkillDemandPage} />
        <ProtectedRoute path="/admin/predictions" allowedRoles={ADMIN_ROLES} component={PredictionsPage} />
        <ProtectedRoute path="/admin/program-impact" allowedRoles={ADMIN_ROLES} component={ProgramImpactPage} />
        <ProtectedRoute path="/admin/email-logs" allowedRoles={SUPER_ADMIN_ROLES} component={EmailLogsPage} />
        <ProtectedRoute path="/trainee/dashboard" allowedRoles={TRAINEE_ROLES} component={TraineeDashboardPage} />
        <ProtectedRoute path="/trainee/profile" allowedRoles={TRAINEE_ROLES} component={TraineeProfilePage} />
        <ProtectedRoute path="/trainee/skills" allowedRoles={TRAINEE_ROLES} component={TraineeSkillsPage} />
        <ProtectedRoute path="/trainee/skill-gap" allowedRoles={TRAINEE_ROLES} component={TraineeGapPage} />
        <ProtectedRoute path="/trainee/assessment" allowedRoles={TRAINEE_ROLES} component={TraineeAssessmentListPage} />
        <ProtectedRoute path="/trainee/assessment/history" allowedRoles={TRAINEE_ROLES} component={TraineeAssessmentHistoryPage} />
        <ProtectedRoute path="/trainee/assessment/result/:attempt_id" allowedRoles={TRAINEE_ROLES} component={TraineeAssessmentResultPage} />
        <ProtectedRoute path="/trainee/jobs" allowedRoles={TRAINEE_ROLES} component={TraineeJobsPage} />
        <ProtectedRoute path="/trainee/training" allowedRoles={TRAINEE_ROLES} component={TraineeTrainingPage} />
        <ProtectedRoute path="/trainee/recommendations" allowedRoles={TRAINEE_ROLES} component={TraineeRecommendationsPage} />
        <ProtectedRoute path="/employer/dashboard" allowedRoles={EMPLOYER_ROLES} component={EmployerDashboardPage} />
        <ProtectedRoute path="/employer/jobs" allowedRoles={EMPLOYER_ROLES} component={EmployerJobsPage} />
        <ProtectedRoute path="/institute/dashboard" allowedRoles={INSTITUTE_ROLES} component={InstituteDashboardPage} />
        <ProtectedRoute path="/institute/programs" allowedRoles={INSTITUTE_ROLES} component={InstituteProgramsPage} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
            <AuthenticatedChatWidget />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
