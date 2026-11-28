import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { Spinner } from "@/components/ui/spinner";
import { ApplicationDetailPage } from "@/features/applications/ApplicationDetailPage";
import { ApplicationsPage } from "@/features/applications/ApplicationsPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { CompaniesPage } from "@/features/companies/CompaniesPage";
import { CompanyDetailPage } from "@/features/companies/CompanyDetailPage";
import { OverviewPage } from "@/features/dashboard/OverviewPage";
import { EmailReviewPage } from "@/features/email-review/EmailReviewPage";
import { IntegrationsPage } from "@/features/integrations/IntegrationsPage";
import { SavedJobsPage } from "@/features/jobs/SavedJobsPage";
import { LandingPage } from "@/features/landing/LandingPage";
import { NotFoundPage } from "@/features/landing/NotFoundPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { useCurrentUser } from "@/lib/auth";

function HomeGate() {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
        <Spinner />
        <span>Loading ApplyTrack...</span>
      </div>
    );
  }

  return user ? <OverviewPage /> : <LandingPage />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeGate />} />
        <Route path="/welcome" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/:applicationId" element={<ApplicationDetailPage />} />
          <Route path="/jobs" element={<SavedJobsPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/companies/:companyId" element={<CompanyDetailPage />} />
          <Route path="/email-review" element={<EmailReviewPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
