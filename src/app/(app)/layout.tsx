import { AppShell } from "@/components/app-shell";
import { BASE_PATH } from "@/lib/http";
import { canUpload, getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Sidomenyn runt alla inloggade sidor. Utan session renderas barnen utan meny;
// sidorna skickar själva vidare till inloggningen.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;
  return (
    <AppShell userName={user.name || user.email} canUpload={canUpload(user)} logoutAction={`${BASE_PATH}/logout`}>
      {children}
    </AppShell>
  );
}
