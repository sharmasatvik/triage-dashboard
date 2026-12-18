import type {Row} from "../../../core/models/usage.model";

export const metrics = {rate: "Error rate", peak: "Peak p95", cost: "Cost"};
export type Metric = keyof typeof metrics;
export const alertThresholdPoints = 0.25;

/** Sums observed rows, preserving unknown cost, latency and zero-traffic rates as null. */
function summarize(rows: Row[]) {
    let requests = 0,
        errors = 0,
        cost: number | null = null,
        peak: number | null = null;
    for (const row of rows) {
        requests += row.requests;
        errors += row.errors;
        if (row.cost_usd !== null) cost = (cost ?? 0) + row.cost_usd;
        if (row.p95_ms !== null) peak = Math.max(peak ?? 0, row.p95_ms);
    }
  return {
    requests,
    errors,
    rate: requests ? (100 * errors) / requests : null,
      cost,
      peak,
  };
}

type Point = ReturnType<typeof summarize> | null;

/** Computes the weighted rate for a complete window. Gaps make the comparison unavailable. */
function windowRate(points: Point[]) {
    let requests = 0,
        errors = 0;
    for (const p of points) {
        if (!p) return null;
        requests += p.requests;
        errors += p.errors;
    }
    return requests ? (100 * errors) / requests : null;
}

/** Compares two equal windows of up to seven days and locates a sustained rise using prior traffic. */
function change(points: Point[]) {
    const days = Math.min(7, Math.floor(points.length / 2));
    const before = windowRate(points.slice(-2 * days, -days));
    const recent = windowRate(points.slice(-days));
    const delta = before === null || recent === null ? null : recent - before;
    let onset: number | null = null;
    if (delta !== null && delta >= alertThresholdPoints) {
        for (let i = days; i <= points.length - 3; i++) {
            const baseline = windowRate(points.slice(i - days, i));
            if (
                baseline !== null &&
                points
                    .slice(i, i + 3)
                    .every(
                        (p) => p?.rate != null && p.rate >= baseline + alertThresholdPoints,
                    )
            ) {
                onset = i;
                break;
            }
        }
    }
    return {delta, onset};
}

/** Builds the inclusive calendar so even a completely missing source day occupies a column. */
export function calendar(start: string, end: string) {
    const dates: string[] = [];
    for (let day = Date.parse(start); day <= Date.parse(end); day += 86400000)
        dates.push(new Date(day).toISOString().slice(0, 10));
    return dates;
}

/** Groups regional rows per service and date for the current filter. Missing service-days remain gaps. */
export function analyze(rows: Row[], dates: string[], service: string) {
    const names = service
        ? [service]
        : [...new Set(rows.map((r) => r.service))].sort();
    const groups = new Map<string, Map<string, Row[]>>();
    const selected = rows.filter(
    (r) =>
        (!service || r.service === service) &&
        r.date >= dates[0] &&
        r.date <= dates.at(-1)!,
  );
    for (const row of selected) {
        const series = groups.get(row.service) ?? new Map<string, Row[]>();
        const bucket = series.get(row.date) ?? [];
        bucket.push(row);
        series.set(row.date, bucket);
        groups.set(row.service, series);
    }
    const series = names
    .map((name) => {
        const byDay = groups.get(name);
        const points = dates.map((day) => {
            const bucket = byDay?.get(day);
            return bucket ? summarize(bucket) : null;
        });
      return {
        name,
          points,
          rate: windowRate(points.filter((p) => p !== null)),
          ...change(points),
      };
    })
        .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
    const priority = series
        .filter((s) => s.delta !== null && s.delta >= alertThresholdPoints)
    .sort((a, b) => b.delta! - a.delta!)[0];
  return {
      dates,
      series,
      lead: priority ?? series[0],
      total: selected.length ? summarize(selected) : null,
      partial:
          series.some((s) => s.points.includes(null)) ||
          selected.some((r) => r.cost_usd === null),
  };
}
export type DashboardView = ReturnType<typeof analyze>;
export type Series = DashboardView["series"][number];

/** Ranks the observed services on day index i. Only the first three receive individual bar segments. */
export function breakdown(series: Series[], i: number) {
    const entries = series
        .flatMap((s) => {
            const point = s.points[i];
            return point ? [{name: s.name, errors: point.errors}] : [];
        })
        .sort((a, b) => b.errors - a.errors);
    const total = entries.reduce((sum, item) => sum + item.errors, 0);
    const top = entries.slice(0, 3);
    const others = entries.slice(3);
    return {
        total,
        count: entries.length,
        others,
        parts: others.length
            ? [
                ...top,
                {
                    name: "Other services",
                    errors: others.reduce((sum, item) => sum + item.errors, 0),
                },
            ]
            : top,
    };
}
