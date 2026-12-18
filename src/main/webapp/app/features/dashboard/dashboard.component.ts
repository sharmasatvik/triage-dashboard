import {Component, computed, inject, signal} from "@angular/core";
import type {Snapshot} from "../../core/models/usage.model";
import {UsageApi} from "../../core/services/usage-api.service";
import {IconComponent} from "../../shared/components/icon/icon.component";
import {date, format} from "../../shared/utils/format";
import {analyze, calendar, type Metric} from "./analysis/usage-analysis";
import {BreakdownComponent} from "./components/breakdown/breakdown.component";
import {DailyTrendsComponent} from "./components/daily-trends/daily-trends.component";
import {SignalsComponent} from "./components/signals/signals.component";

@Component({
  selector: "app-dashboard",
  imports: [
    IconComponent,
      BreakdownComponent,
    DailyTrendsComponent,
      SignalsComponent,
  ],
  templateUrl: "./dashboard.component.html",
    styleUrl: "./dashboard.component.css",
})
export class DashboardComponent {
  readonly date = date;
    readonly format = format;
    readonly snapshot = signal<Snapshot | null>(null);
    readonly failed = signal(false);
    readonly dates = signal<string[]>([]);
    readonly service = signal("");
    readonly focus = signal("");
    readonly day = signal(0);
    readonly metric = signal<Metric>("rate");
    readonly playing = signal(false);
    readonly view = computed(() =>
        analyze(this.snapshot()?.rows ?? [], this.dates(), this.service()),
    );
    readonly selected = computed(
        () =>
            this.view().series.find((s) => s.name === this.focus()) ??
            this.view().lead,
    );
    private timer?: number;
    services: string[] = [];
    first = "";
    last = "";

    /** Loads the full snapshot and selects the latest day in its available date range. */
  constructor() {
    inject(UsageApi)
      .load()
      .then((data) => {
          this.services = [...new Set(data.rows.map((r) => r.service))].sort();
          const ordered = data.rows.map((r) => r.date).sort();
          this.first = ordered[0];
          this.last = ordered.at(-1)!;
          this.snapshot.set(data);
          this.range(this.first, this.last);
      })
      .catch(() => this.failed.set(true));
  }

    /** Applies inclusive ISO dates start and end, returning the playhead to the last day. */
  range(start: string, end: string) {
        this.dates.set(calendar(start, end));
        this.focus.set("");
        this.seek(this.dates().length - 1);
    }

    /** Applies name globally. The empty value restores all services. */
    filter(name: string) {
        this.pause();
        this.service.set(name);
        this.focus.set("");
  }

    /** Highlights name without narrowing the comparison to a single service. */
    inspect(name: string) {
        this.focus.set(name);
        this.pause();
    }

    /** Selects a cell's service and date index together. */
    choose(cell: { name: string; day: number }) {
        this.inspect(cell.name);
        this.seek(cell.day);
  }

    /** Pauses playback and moves to day index i. */
    seek(i: number) {
        this.pause();
        this.day.set(i);
  }

    /** Rewinds at the end of the range and advances all linked panels one day at a time. */
    play() {
        if (this.playing()) {
            this.pause();
            return;
        }
        const last = this.dates().length - 1;
        if (!last) return;
        if (this.day() === last) this.day.set(0);
        this.playing.set(true);
        this.timer = window.setInterval(() => {
            this.day.update((i) => Math.min(i + 1, last));
            if (this.day() === last) this.pause();
        }, 900);
    }

    /** Stops the replay without changing the selected day. */
    pause() {
        window.clearInterval(this.timer);
        this.playing.set(false);
    }

    /** Releases the playback timer when leaving the dashboard. */
    ngOnDestroy() {
        this.pause();
  }
}
