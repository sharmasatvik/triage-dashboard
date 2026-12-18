import { Component, Input, output } from "@angular/core";
import type { DashboardView } from "../../analysis/usage-analysis";
import { IconComponent } from "../../../../shared/components/icon/icon.component";
import { SparklineComponent } from "../../../../shared/components/sparkline/sparkline.component";

@Component({
  selector: "app-summary-cards",
  imports: [IconComponent, SparklineComponent],
  templateUrl: "./summary-cards.component.html",
  styleUrl: "./summary-cards.component.css",
})
export class SummaryCardsComponent {
  @Input({ required: true }) view!: DashboardView;
  readonly review = output<void>();
}
