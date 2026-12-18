import {Component, computed, input, output} from "@angular/core";
import {breakdown, type Series} from "../../analysis/usage-analysis";
import {date, format} from "../../../../shared/utils/format";

@Component({
    selector: "app-breakdown",
    templateUrl: "./breakdown.component.html",
    styleUrl: "./breakdown.component.css",
})
export class BreakdownComponent {
    readonly series = input.required<Series[]>();
    readonly day = input.required<number>();
    readonly dateKey = input.required<string>();
    readonly inspect = output<string>();
    readonly expand = output<void>();
    readonly date = date;
    readonly format = format;
    readonly report = computed(() => breakdown(this.series(), this.day()));
    readonly colors = ["#ba3624", "#8172ac", "#b5abcf", "#d3cfc3"];

    /** Formats the share of daily errors represented by count, with no ratio on zero-error days. */
    share(count: number) {
        return this.report().total
            ? ((100 * count) / this.report().total).toFixed(1) + "%"
            : "—";
    }
}
