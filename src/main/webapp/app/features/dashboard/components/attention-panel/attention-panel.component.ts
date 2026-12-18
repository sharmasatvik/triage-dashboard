import { Component, Input, output } from "@angular/core";
import type { DashboardView } from "../../analysis/usage-analysis";
import { IconComponent } from "../../../../shared/components/icon/icon.component";

import { format } from "../../../../shared/utils/format";
import { alertThresholdPoints } from "../../analysis/usage-analysis";

@Component({
  selector: "app-attention-panel",
  imports: [IconComponent],
  templateUrl: "./attention-panel.component.html",
  styleUrl: "./attention-panel.component.css",
})
export class AttentionPanelComponent {
  @Input({ required: true }) view!: DashboardView;
  @Input({ required: true }) service!: string;
  readonly inspect = output<string>();
  readonly fmt = format;
  readonly threshold = alertThresholdPoints;
}
