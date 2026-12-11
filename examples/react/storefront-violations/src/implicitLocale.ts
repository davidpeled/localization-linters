// expect: localization/require-explicit-locale
export function formatPlacedAt(date: Date): string {
  // Formats in the browser's language, not the one the user picked in the app.
  return date.toLocaleDateString();
}
