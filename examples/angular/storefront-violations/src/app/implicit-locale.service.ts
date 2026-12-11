// expect: localization/require-explicit-locale
import { Injectable } from "@angular/core";

@Injectable({ providedIn: "root" })
export class PriceService {
  // Formats with the browser's locale, not LOCALE_ID.
  format(amount: number): string {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: "EUR" }).format(amount);
  }
}
