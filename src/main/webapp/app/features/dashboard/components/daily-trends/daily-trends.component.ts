import {Component, computed, input, output, signal} from "@angular/core";
import {type Metric, metrics, type Series,} from "../../analysis/usage-analysis";
import {date, format} from "../../../../shared/utils/format";
import {path} from "../../../../shared/utils/chart-path";

@Component({
  selector: "app-daily-trends",
  templateUrl: "./daily-trends.component.html",
  styleUrl: "./daily-trends.component.css",
})
export class DailyTrendsComponent {
    readonly series = input.required<Series>();
    readonly dates = input.required<string[]>();
    readonly day = input.required<number>();
    readonly metric = input.required<Metric>();
    readonly seek = output<number>();
    readonly hover = signal<number | null>(null);
    readonly index = computed(() =>
        Math.min(this.hover() ?? this.day(), this.dates().length - 1),
    );
  readonly date = date;
    readonly title = computed(() =>
        this.metric() === "rate" ? "Daily error rate" : metrics[this.metric()],
    );
    readonly values = computed(() =>
        this.series().points.map((p) => p?.[this.metric()] ?? null),
    );
    readonly max = computed(() => {
        const highest = Math.max(0, ...this.values().flatMap((n) => n ?? []));
        if (!highest) return 1;
        const unit = 10 ** Math.floor(Math.log10(highest));
        return (Math.ceil((highest / unit) * 2) * unit) / 2;
    });
    readonly ticks = computed(() => [
        ...new Set(
            [0, 1, 2, 3, 4].map((n) =>
                Math.round(((this.dates().length - 1) * n) / 4),
            ),
        ),
    ]);
    readonly line = computed(() => path(this.values(), this.max()));
    readonly area = computed(() => path(this.values(), this.max(), 0, true));
    readonly onset = computed(() =>
        this.metric() === "rate" ? this.series().onset : null,
    );

    /** Converts the sample index i to its horizontal percentage. A single day is centered. */
  x(i: number) {
        return this.dates().length === 1
      ? 50
            : (100 * i) / (this.dates().length - 1);
  }

    /** Returns the normalized height of the sample at i. */
    y(i: number) {
        return ((this.values()[i] ?? 0) / this.max()) * 100;
    }

    /** Chooses a day from event e, clamping the pointer to the plotted range. */
  point(e: MouseEvent) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
        return Math.round(
      Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) *
            (this.dates().length - 1),
    );
    }

    /** Uses the selected metric's unit for value n and preserves unknown values. */
    show(n: number | null) {
        return n === null
            ? "—"
            : format(n, this.metric()) + (this.metric() === "peak" ? " ms" : "");
    }

    /** Formats value n for the chart axis without redundant trailing zeros. */
    tick(n: number) {
        if (this.metric() === "rate") return +n.toFixed(3) + "%";
        if (this.metric() === "cost") return "$" + Number(n.toFixed(2));
        return n.toLocaleString("en-US", {maximumFractionDigits: 2});
  }
}
