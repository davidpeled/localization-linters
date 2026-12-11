import { formatDate } from "@angular/common";
import { inject, Injectable, LOCALE_ID } from "@angular/core";
import { TranslateService } from "@ngx-translate/core";

/** Text built in code goes through the same keys and the active locale as the templates. */
@Injectable({ providedIn: "root" })
export class OrderLabelService {
  private readonly translate = inject(TranslateService);
  private readonly localeId = inject(LOCALE_ID);

  placedOn(date: Date): string {
    return `${this.translate.instant("cart.placedOn")} ${formatDate(date, "mediumDate", this.localeId)}`;
  }

  itemCount(count: number): string {
    return this.translate.instant("cart.items", { count });
  }

  sortByName<T extends { name: string }>(items: T[]): T[] {
    return [...items].sort((a, b) => a.name.localeCompare(b.name, this.localeId));
  }

  relative(days: number): string {
    return new Intl.RelativeTimeFormat(this.localeId, { numeric: "auto" }).format(days, "day");
  }
}
