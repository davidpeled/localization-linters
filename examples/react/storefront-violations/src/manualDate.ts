// expect: localization/no-manual-date-formatting
export function formatPlacedAt(date: Date): string {
  // 3/4/2026 is March 4th in the US and April 3rd in Europe.
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}
