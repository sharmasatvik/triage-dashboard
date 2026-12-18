/**
 * Maps `values` from the `min` to `max` range into a 100 × 100 SVG path, breaking at nulls.
 * Set `fill` to close each segment against the chart baseline.
 */
export function path(
  values: (number | null)[],
  max: number,
  min = 0,
  fill = false,
) {
  let line = "",
    start = "",
    last = "";

  /** Finishes the current segment and resets its starting point before the next run of samples. */
  function close() {
    if (start && fill) line += " L" + last + ",100 L" + start + ",100 Z";
    start = "";
  }
  values.forEach((v, i) => {
    if (v === null) {
      close();
      return;
    }
    const x = String(
      values.length === 1 ? 50 : (100 * i) / (values.length - 1),
    );
    line +=
      (start ? " L" : " M") +
      x +
      "," +
      (100 - (100 * (v - min)) / (max - min || 1));
    if (!start) start = x;
    last = x;
  });
  close();
  return line;
}
