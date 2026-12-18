import type { Row } from "../../../core/models/usage.model";
import { format } from "../../../shared/utils/format";
import { path } from "../../../shared/utils/chart-path";
export type Metric = "rate" | "requests" | "cost";

/** Aggregates `rows` using total errors divided by total requests. Unknown cost or latency stays null when no values exist. */
function summarize(rows: Row[]) {
  const requests = rows.reduce((sum, r) => sum + r.requests, 0);
  const errors = rows.reduce((sum, r) => sum + r.errors, 0);
  const costs = rows.flatMap((r) => r.cost_usd ?? []);
  const latency = rows.flatMap((r) => r.p95_ms ?? []);
  return {
    requests,
    errors,
    rate: requests ? (100 * errors) / requests : null,
    cost: costs.length ? costs.reduce((a, b) => a + b) : null,
    peak: latency.length ? Math.max(...latency) : null,
  };
}

interface Selection {
  rows: Row[];
  dates: string[];
  services: string[];
  start: string;
  end: string;
  service: string;
  metric: Metric;
}
const comparisonDays = 7;
export const alertThresholdPoints = 0.25;

/**
 * Uses `selection` to filter by service and inclusive dates, then builds cards, table rows and the selected chart.
 * Ranks error-rate changes only for services with complete data in both comparison windows.
 */
export function analyze(selection: Selection) {
  const dates = selection.dates.filter(
    (d) => d >= selection.start && d <= selection.end,
  );
  const rows = selection.rows.filter(
    (r) =>
      (!selection.service || r.service === selection.service) &&
      dates.includes(r.date),
  );
  const total = summarize(rows);
  const daily = dates.map((d) => {
    const subset = rows.filter((r) => r.date === d);
    const day = summarize(subset);
    return {
      ...day,
      date: d,
      requests: subset.length ? day.requests : null,
      partial:
        new Set(subset.map((r) => r.service)).size <
          (selection.service ? 1 : selection.services.length) ||
        (selection.metric === "cost" &&
          subset.some((r) => r.cost_usd === null)),
    };
  });
  const days = Math.min(comparisonDays, Math.floor(dates.length / 2));
  const services = selection.services
    .filter((s) => !selection.service || s === selection.service)
    .map((name) => {
      const items = rows.filter((r) => r.service === name);
      const trend = dates.map(
        (d) => summarize(items.filter((r) => r.date === d)).rate,
      );
      const recent = items.filter((r) => dates.slice(-days).includes(r.date));
      const prior = items.filter((r) =>
        dates.slice(-2 * days, -days).includes(r.date),
      );
      const now = summarize(recent),
        before = summarize(prior);
      const delta =
        days &&
        new Set(recent.map((r) => r.date)).size === days &&
        new Set(prior.map((r) => r.date)).size === days &&
        now.rate !== null &&
        before.rate !== null
          ? now.rate - before.rate
          : null;
      return {
        name,
        ...summarize(items),
        trend,
        delta,
        now,
        before,
        region: items[0]?.region,
        missing: new Set(items.map((r) => r.date)).size < dates.length,
      };
    });
  const worst = services
    .filter((s) => s.delta !== null)
    .sort((a, b) => b.delta! - a.delta!)[0];
  const alert = worst && worst.delta! >= alertThresholdPoints ? worst : null;
  const values = daily.map((d) => d[selection.metric]);
  const highest = Math.max(0, ...values.flatMap((n) => n ?? []));
  const unit = 10 ** Math.floor(Math.log10((highest || 1) / 4));
  const max = 4 * unit * Math.ceil(highest / 4 / unit || 1);
  const incomplete =
    daily.some((day) => day.requests === null) ||
    services.some((s) => s.missing);
  const cards = [
    {
      key: "requests",
      title: "Total requests",
      value: rows.length ? format(total.requests, "", true) : "—",
      icon: "arrow-right-left",
      note: rows.length
        ? format(total.requests) + " requests"
        : "No recorded traffic",
      values: daily.map((d) => d.requests),
    },
    {
      key: "rate",
      title: "Error rate",
      value: format(total.rate, "rate"),
      icon: "triangle-alert",
      note: rows.length
        ? format(total.errors) + " errors"
        : "No recorded errors",
      values: daily.map((d) => d.rate),
    },
    {
      key: "cost",
      title: "Total cost",
      value: format(total.cost, "cost"),
      icon: "dollar-sign",
      note:
        total.cost === null
          ? "No verified cost"
          : format(
              total.cost / daily.filter((d) => d.cost !== null).length,
              "cost",
            ) + " / day avg",
      values: daily.map((d) => d.cost),
    },
  ];
  return {
    daily,
    days,
    services,
    alert,
    worst,
    total,
    cards,
    max,
    values,
    incomplete,
    partialCost: rows.some((r) => r.cost_usd === null),
    line: path(values, max),
    area: path(values, max, 0, true),
    ticks: [
      ...new Set(
        Array.from({ length: 6 }, (_, i) =>
          Math.round((i * (dates.length - 1)) / 5),
        ),
      ),
    ],
  };
}

export type DashboardView = ReturnType<typeof analyze>;
