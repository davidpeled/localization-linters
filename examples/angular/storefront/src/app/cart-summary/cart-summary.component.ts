import { CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, input } from "@angular/core";
import { TranslatePipe } from "@ngx-translate/core";
import { OrderLabelService } from "../services/order-label.service";

export interface Line {
  name: string;
  imageUrl: string;
  priceCents: number;
}

@Component({
  selector: "app-cart-summary",
  imports: [CurrencyPipe, DatePipe, TranslatePipe],
  templateUrl: "./cart-summary.component.html",
})
export class CartSummaryComponent {
  private readonly labels = inject(OrderLabelService);

  readonly lines = input.required<Line[]>();
  readonly placedAt = input.required<Date>();

  get sortedLines(): Line[] {
    return this.labels.sortByName(this.lines());
  }

  get totalCents(): number {
    return this.lines().reduce((sum, line) => sum + line.priceCents, 0);
  }
}
