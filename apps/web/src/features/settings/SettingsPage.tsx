import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/lib/auth";
import { ThemeToggle, useTheme } from "@/lib/theme";

export function SettingsPage() {
  const { data: user } = useCurrentUser();
  const { theme } = useTheme();

  return (
    <PageContainer title="Settings">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm text-muted-foreground">
            <p>
              Name: <span className="font-medium text-foreground">{user?.name ?? "—"}</span>
            </p>
            <p>
              Email: <span className="font-medium text-foreground">{user?.email ?? "—"}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Appearance</CardTitle>
            <ThemeToggle />
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Current theme: <span className="font-medium capitalize text-foreground">{theme}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data &amp; Account Lifecycle</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Data export and account deletion controls will be enabled in Phase 8.
            </p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
