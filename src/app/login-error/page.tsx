import { BASE_PATH } from "@/lib/http";

export default async function LoginError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message =
    error === "logged_out"
      ? "Du är utloggad."
      : error === "oidc_state"
        ? "Inloggningen tog för lång tid eller cookies blockerades. Försök igen."
        : error
          ? "Inloggningen misslyckades. Försök igen."
          : "Du behöver logga in.";
  return (
    <main>
      <h1>Gäst-wifi</h1>
      <p>{message}</p>
      <p><a className="btn" href={`${BASE_PATH}/login`}>Logga in med KTH</a></p>
    </main>
  );
}
