/** Every date, time and amount on screen goes through these, with the language the user chose. */

export function formatOrderDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatPrice(cents: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

export function sortByName<T extends { name: string }>(items: T[], locale: string): T[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, locale));
}

/** For the API, not for people: ISO 8601. */
export function toApiDate(date: Date): string {
  return date.toISOString();
}

/** The user's time zone, read from the browser settings. */
export const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
