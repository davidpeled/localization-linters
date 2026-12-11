// expect: localization/no-manual-date-formatting
import { Injectable } from "@angular/core";

@Injectable({ providedIn: "root" })
export class DateLabelService {
  label(date: Date): string {
    return date.getHours() + ":" + String(date.getMinutes()).padStart(2, "0");
  }
}
