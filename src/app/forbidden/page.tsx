import { BASE_PATH } from "@/lib/http";
import { Brand } from "@/components/shell";
import { KthPattern } from "@/components/kth-pattern";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Inloggad via KTH men utan roll i den här appen (se src/lib/roles.ts).
export default async function Forbidden() {
  const user = await getCurrentUser();
  return (
    <div className="signin">
      <KthPattern className="hero-pattern" />
      <div className="signin-card">
        <Brand />
        <h1>Ingen behörighet</h1>
        <p>
          {user ? `${user.name || user.email} har` : "Du har"} inte behörighet att se Gäst-Wi-Fi-koden. Kontakta bibliotekets IT
          om du behöver åtkomst.
        </p>
        <form action={`${BASE_PATH}/logout`} method="post">
          <button type="submit" className="btn">Logga ut</button>
        </form>
      </div>
    </div>
  );
}
