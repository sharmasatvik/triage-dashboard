import {
    afterRenderEffect,
    Component,
    computed,
    ElementRef,
    HostListener,
    input,
    linkedSignal,
    output,
    signal,
    viewChild,
} from "@angular/core";
import {IconComponent} from "../../../../shared/components/icon/icon.component";
import {date, format} from "../../../../shared/utils/format";
import {type DashboardView, type Metric, metrics, type Series,} from "../../analysis/usage-analysis";

@Component({
    selector: "app-signals",
    imports: [IconComponent],
    templateUrl: "./signals.component.html",
    styleUrl: "./signals.component.css",
})
export class SignalsComponent {
    readonly view = input.required<DashboardView>();
    readonly selected = input.required<string>();
    readonly day = input.required<number>();
    readonly playing = input.required<boolean>();
    readonly metric = input.required<Metric>();
    readonly choose = output<{ name: string; day: number }>();
    readonly changeMetric = output<Metric>();
    readonly seek = output<number>();
    readonly toggle = output<void>();
    readonly search = viewChild.required<ElementRef<HTMLInputElement>>("search");
    readonly grid = viewChild.required<ElementRef<HTMLDivElement>>("grid");
    readonly query = linkedSignal({
        source: this.view,
        computation: () => "" as string,
    });
    readonly date = date;
    readonly modes = Object.keys(metrics) as Metric[];
    readonly metrics = metrics;
    readonly colors = [
        "#e4e1ea",
        "#cbc4e1",
        "#afa2d5",
        "#9080c0",
        "#7162a6",
        "#f39869",
        "#cc3c2d",
    ];
    readonly limits = {
        rate: [0.15, 0.3, 0.5, 0.8, 1.2, 2],
        peak: [75, 120, 200, 300, 500, 1000],
        cost: [30, 50, 75, 100, 125, 150],
    };
    readonly dates = computed(() => this.view().dates);
    readonly filtered = computed(() =>
        this.view().series.filter((s) =>
            s.name.toLowerCase().includes(this.query().trim().toLowerCase()),
        ),
    );
    readonly progress = computed(() =>
        this.dates().length === 1
            ? 50
            : (100 * this.day()) / (this.dates().length - 1),
    );
    readonly hover = signal<{ text: string; x: number; y: number } | null>(null);

    /** Keeps the playing day visible when the matrix is wider than its scroll container. */
    constructor() {
        afterRenderEffect(() => {
            const day = this.day();
            this.dates();
            const grid = this.grid().nativeElement;
            const cell = grid.querySelectorAll<HTMLElement>(".axis .day")[day];
            if (!cell || grid.scrollWidth <= grid.clientWidth) return;
            const edge = grid.getBoundingClientRect();
            const box = cell.getBoundingClientRect();
            const start =
                edge.left +
                grid.querySelector<HTMLElement>(".axis .name")!.offsetWidth +
                4;
            const end =
                edge.right -
                grid.querySelector<HTMLElement>(".axis .last")!.offsetWidth -
                6;
            if (box.right > end) grid.scrollLeft += box.right - end;
            else if (box.left < start) grid.scrollLeft += box.left - start;
            if (day === this.dates().length - 1) grid.scrollLeft = grid.scrollWidth;
        });
    }

    /** Focuses service search with slash unless a form control or modal owns the keystroke. */
    @HostListener("document:keydown", ["$event"])
    shortcut(e: KeyboardEvent) {
        if (
            e.key !== "/" ||
            e.ctrlKey ||
            e.altKey ||
            e.metaKey ||
            document.querySelector("dialog[open]") ||
            (e.target as HTMLElement)?.matches("input,select,textarea")
        )
            return;
        e.preventDefault();
        this.search().nativeElement.focus();
    }

    /** Formats metric value v in its native units for the table and hover readout. */
    show(v: number | null) {
        return v === null
            ? "—"
            : format(v, this.metric()) + (this.metric() === "peak" ? " ms" : "");
    }

    /** Assigns the fixed color band for v. Null leaves the striped cell visible. */
    color(v: number | null) {
        return v === null
            ? null
            : this.colors[this.limits[this.metric()].filter((n) => v >= n).length];
    }

    /** Describes the lower bound of band i, with the first band open on the low side. */
    legend(i: number) {
        const limit = this.limits[this.metric()][Math.max(0, i - 1)];
        const label =
            this.metric() === "rate"
                ? limit + "%"
                : this.metric() === "peak"
                    ? limit + " ms"
                    : "$" + limit;
        return (i ? "≥ " : "< ") + label;
    }

    /** Describes service s on date index i for keyboard and pointer users. */
    describe(s: Series, i: number) {
        const value = s.points[i]?.[this.metric()] ?? null;
        return (
            s.name +
            " · " +
            date(this.dates()[i]) +
            " · " +
            (value === null ? "Missing" : this.show(value))
        );
    }

    /** Positions the supplied text next to the cell that received event e. */
    hint(e: Event, text: string) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        this.hover.set({
            text,
            x: Math.max(145, Math.min(innerWidth - 145, rect.left + rect.width / 2)),
            y: rect.top < 46 ? rect.bottom + 50 : rect.top,
        });
    }

    /** Moves keyboard focus from index i within a service row using the arrow key in e. */
    navigate(e: KeyboardEvent, i: number) {
        const cell = e.currentTarget as HTMLElement;
        const row = cell.parentElement!;
        const target =
            e.key === "ArrowLeft"
                ? cell.previousElementSibling
                : e.key === "ArrowRight"
                    ? cell.nextElementSibling
                    : e.key === "ArrowUp"
                        ? row.previousElementSibling?.children[i + 1]
                        : e.key === "ArrowDown"
                            ? row.nextElementSibling?.children[i + 1]
                            : null;
        if (
            target instanceof HTMLButtonElement &&
            target.classList.contains("cell")
        ) {
            e.preventDefault();
            target.focus();
        }
    }
}
