// expect: localization/no-hardcoded-date-pattern
import { format } from "date-fns";

export function formatPlacedAt(date: Date): string {
  return format(date, "dd/MM/yyyy");
}
