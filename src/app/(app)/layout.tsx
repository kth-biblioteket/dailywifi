import { AppShell } from "@/components/app-shell";
import { BASE_PATH } from "@/lib/http";
import { ROLE_LABEL } from "@/lib/roles";
import { getCurrentUser, userRole } from "@/lib/session";

export const dynamic = "force-dynamic";

// Sidomenyn runt alla inloggade sidor. Utan session renderas barnen utan meny;
// sidorna skickar själva vidare till inloggningen.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const role = user ? userRole(user) : null;
  // Utan session, eller utan roll, renderas sidan utan meny.
  if (!user || !role) return <>{children}</>;
  return (
    <AppShell userName={user.name || user.email} roleLabel={ROLE_LABEL[role]} canUpload={role === "admin"} logoutAction={`${BASE_PATH}/logout`}>
      {children}
    </AppShell>
  );
}
