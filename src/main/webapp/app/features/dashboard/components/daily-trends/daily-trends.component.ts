import { Component, Input, output } from "@angular/core";
import type { DashboardView } from "../../analysis/usage-analysis";

import { date, format } from "../../../../shared/utils/format";
import type { Metric } from "../../analysis/usage-analysis";
const metrics: Metric[] = ["rate", "requests", "cost"];
const names = { rate: "Error rate", requests: "Requests", cost: "Cost" };

@Component({
  selector: "app-daily-trends",
  imports: [],
  templateUrl: "./daily-trends.component.html",
  styleUrl: "./daily-trends.component.css",
})
export class DailyTrendsComponent {
  @Input({ required: true }) view!: DashboardView;

  @Input({ required: true }) metric!: Metric;
  readonly metricChange = output<Metric>();
  hover: number | null = null;
  readonly metrics = metrics;
  readonly names = names;
  readonly date = date;
  readonly fmt = format;

  /** Clears the tooltip when new inputs invalidate the highlighted day. */
  ngOnChanges() {
    this.hover = null;
  }

  /** Maps zero-based day index `i` to a horizontal percentage, centering a single day. */
  x(i: number) {
    return this.view.daily.length === 1
      ? 50
      : (i * 100) / (this.view.daily.length - 1);
  }

  /** Uses the pointer position in `e` to highlight the nearest day within the chart bounds. */
  point(e: MouseEvent) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.hover = Math.round(
      Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) *
        (this.view.daily.length - 1),
    );
  }
}
