import { Component, signal, inject } from "@angular/core";
import { IconComponent } from "../../shared/components/icon/icon.component";
import { UsageApi } from "../../core/services/usage-api.service";
import type { Row } from "../../core/models/usage.model";
import { date } from "../../shared/utils/format";
import {
  analyze,
  type Metric,
  type DashboardView,
} from "./analysis/usage-analysis";
import { SummaryCardsComponent } from "./components/summary-cards/summary-cards.component";
import { DailyTrendsComponent } from "./components/daily-trends/daily-trends.component";
import { AttentionPanelComponent } from "./components/attention-panel/attention-panel.component";
import { ServiceTableComponent } from "./components/service-table/service-table.component";
@Component({
  selector: "app-dashboard",
  imports: [
    IconComponent,
    SummaryCardsComponent,
    DailyTrendsComponent,
    AttentionPanelComponent,
    ServiceTableComponent,
  ],
  templateUrl: "./dashboard.component.html",
})
export class DashboardComponent {
  ready = signal(false);
  failed = signal(false);
  rows: Row[] = [];
  issues: string[] = [];
  services: string[] = [];
  dates: string[] = [];
  start = "";
  end = "";
  service = "";

  metric: Metric = "rate";
  readonly date = date;
  view!: DashboardView;

  /** Loads the snapshot and selects all available dates. A failed load displays the error state. */
  constructor() {
    inject(UsageApi)
      .load()
      .then((data) => {
        this.rows = data.rows;
        this.issues = data.issues;
        this.services = [...new Set(this.rows.map((r) => r.service))].sort();
        this.dates = [...new Set(this.rows.map((r) => r.date))].sort();
        this.range(this.dates[0], this.dates.at(-1)!);
        this.ready.set(true);
      })
      .catch(() => this.failed.set(true));
  }

  /** Applies inclusive ISO date strings `start` and `end` and refreshes the dashboard. */
  range(start: string, end: string) {
    this.start = start;
    this.end = end;
    this.update();
  }

  /** Filters the dashboard by service `name`. An empty string includes all services. */
  select(name: string) {
    this.service = name;

    this.update();
  }

  /** Recomputes the dashboard view from the current filters and metric without another API call. */
  update() {
    this.view = analyze(this);
  }

  /** Opens the error-rate view for service `s` and scrolls to the summary. An empty string restores the overview. */
  inspect(s: string) {
    this.metric = "rate";
    this.select(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}
