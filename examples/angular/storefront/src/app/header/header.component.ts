import { Component, input } from "@angular/core";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: "app-header",
  imports: [TranslatePipe],
  templateUrl: "./header.component.html",
})
export class HeaderComponent {
  readonly cartCount = input.required<number>();
}
