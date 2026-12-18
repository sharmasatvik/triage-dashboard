import { Component, Input } from "@angular/core";
import { path } from "../../utils/chart-path";
@Component({
  selector: "spark-line",
  template: ` <svg
    viewBox="0 -6 100 112"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient [id]="id" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".2" />
        <stop offset="1" stop-color="currentColor" stop-opacity=".01" />
      </linearGradient>
    </defs>
    <path [attr.d]="shade" [attr.fill]="'url(#' + id + ')'" />
    <path
      [attr.d]="line"
      vector-effect="non-scaling-stroke"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
      fill="none"
    />
  </svg>`,
})
export class SparklineComponent {
  static count = 0;
  id = "spark" + SparklineComponent.count++;
  shade = "";
  line = "";

  /** Scales the ordered samples in `v` to the sparkline bounds. Null samples leave gaps in both paths. */
  @Input() set values(v: (number | null)[]) {
    const a = v.flatMap((x) => x ?? []);
    const max = Math.max(...a),
      min = Math.min(...a);
    this.line = path(v, max, min);
    this.shade = path(v, max, min, true);
  }
}
