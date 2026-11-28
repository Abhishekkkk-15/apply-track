import { Navigate } from "react-router-dom";
import { getGoogleLoginUrl, useCurrentUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function LoginPage() {
  const { data: user, isLoading } = useCurrentUser();

  if (!isLoading && user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg">Sign in to ApplyTrack</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Track job applications, timelines, and follow-ups in one centralized workspace.
          </p>
          <a href={getGoogleLoginUrl()} className="block">
            <Button className="w-full">Continue with Google</Button>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
