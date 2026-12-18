import { Component, Input, output } from "@angular/core";
import type { DashboardView } from "../../analysis/usage-analysis";
import { IconComponent } from "../../../../shared/components/icon/icon.component";
import { SparklineComponent } from "../../../../shared/components/sparkline/sparkline.component";
import { format } from "../../../../shared/utils/format";
import type { SimpleChanges } from "@angular/core";
const icons: Record<string, string> = {
  search: "search",
  "auth-api": "key-round",
  "payments-api": "credit-card",
  reports: "file-text",
  "media-resize": "image",
  "web-gateway": "globe",
  ledger: "book-open",
  notifications: "bell",
};
const sortKeys = ["rate", "requests", "errors", "peak", "cost"] as const;
type Key = (typeof sortKeys)[number];

@Component({
  selector: "app-service-table",
  imports: [IconComponent, SparklineComponent],
  templateUrl: "./service-table.component.html",
  styleUrl: "./service-table.component.css",
})
export class ServiceTableComponent {
  @Input({ required: true }) view!: DashboardView;
  @Input({ required: true }) service!: string;
  readonly inspect = output<string>();
  readonly fmt = format;
  query = "";
  sortKey: Key = "rate";
  desc = true;
  readonly icons = icons;

  /** Clears the table search when Angular reports a new service in `changes`. */
  ngOnChanges(changes: SimpleChanges) {
    if (changes["service"]) this.query = "";
  }
  columns: [Key, string][] = [
    ["requests", "Requests"],
    ["errors", "Errors"],
    ["rate", "Error rate"],
    ["peak", "Peak p95"],
    ["cost", "Cost"],
  ];

  /** Sorts a new column `key` in descending order or reverses the current column. */
  sort(key: Key) {
    this.desc = this.sortKey !== key || !this.desc;
    this.sortKey = key;
  }

  /** Returns matching services in the requested sort order, keeping missing values last. */
  get filtered() {
    const key = this.sortKey;
    return this.view.services
      .filter((s) => s.name.includes(this.query.trim().toLowerCase()))
      .sort((a, b) => {
        const x = a[key],
          y = b[key];
        return x === null
          ? 1
          : y === null
            ? -1
            : (this.desc ? -1 : 1) * (x - y);
      });
  }
}
