import { BASE_PATH } from "@/lib/http";
import { Brand } from "@/components/shell";
import { KthPattern } from "@/components/kth-pattern";

export default async function LoginError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const loggedOut = error === "logged_out";
  const message = loggedOut
    ? "Du är utloggad."
    : error === "oidc_state"
      ? "Inloggningen tog för lång tid eller cookies blockerades. Försök igen."
      : error
        ? "Inloggningen misslyckades. Försök igen."
        : "Du behöver logga in för att se Gäst-Wi-Fi-koden.";
  return (
    <div className="signin">
      <KthPattern className="hero-pattern" />
      <div className="signin-card">
        <Brand />
        <h1>{loggedOut ? "Utloggad" : "Logga in"}</h1>
        <p>{message}</p>
        <a className="btn" href={`${BASE_PATH}/login`}>Logga in med KTH</a>
      </div>
    </div>
  );
}
