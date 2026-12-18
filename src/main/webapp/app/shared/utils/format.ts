/**
 * Formats `n` using `metric` for percentages or USD, with a dash for null.
 * Set `compact` to abbreviate large counts and amounts.
 */
export function format(n: number | null, metric: string = "", compact = false) {
  if (n === null) return "—";
  if (metric === "rate") return n.toFixed(2) + "%";
  return (
    (metric === "cost" ? "$" : "") +
    n.toLocaleString("en-US", {
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 2 : metric === "cost" ? 2 : 0,
      minimumFractionDigits: metric === "cost" && !compact ? 2 : 0,
    })
  );
}

/** Formats ISO date `d` in local time. Set `year` to include the four-digit year. */
export function date(d: string, year = false) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
}
