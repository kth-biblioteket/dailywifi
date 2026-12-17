// Dagens datum som ÅÅÅÅ-MM-DD i svensk tid, oavsett serverns tidszon.
export function todayStockholm(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
