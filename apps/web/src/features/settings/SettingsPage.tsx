import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/lib/auth";

export function SettingsPage() {
  const { data: user } = useCurrentUser();

  return (
    <PageContainer title="Settings">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-slate-700">
            <p>Name: {user?.name ?? "—"}</p>
            <p>Email: {user?.email ?? "—"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data & Account Lifecycle</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500">
              Data export and account deletion controls will be enabled in Phase 8.
            </p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
