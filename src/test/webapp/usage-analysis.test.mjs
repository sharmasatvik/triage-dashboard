import assert from "node:assert/strict";
import test from "node:test";
import {analyze, breakdown, calendar,} from "../../main/webapp/app/features/dashboard/analysis/usage-analysis.ts";

const dates = calendar("2026-10-01", "2026-10-30");

/** Creates a daily observation for service with the given error count and optional date index. */
function row(service, errors, index = 0) {
    return {
        service,
        date: dates[index],
        region: "south",
        requests: 1000,
        errors,
        p95_ms: 50,
        cost_usd: 1,
    };
}

test("Error breakdown ranks the selected day and keeps the remaining services accessible", () => {
    const rows = [5, 30, 20, 1, 2].map((n, i) => row("api" + i, n));
    const view = analyze([...rows, row("api0", 90, 1)], dates, "");
    const first = breakdown(view.series, 0);
    assert.equal(first.total, 58);
    assert.deepEqual(
        first.parts.map((p) => p.errors),
        [30, 20, 5, 3],
    );
    assert.equal(first.others.length, 2);
    assert.equal(breakdown(view.series, 1).total, 90);
    assert.equal(view.total.errors, 148);
});

test("Aggregates regions by traffic and preserves missing days, costs and latency", () => {
    const view = analyze(
        [
            {...row("a", 1), requests: 10, cost_usd: null, p95_ms: null},
            {...row("a", 9), region: "east", requests: 90},
            row("b", 20),
        ],
        dates.slice(0, 2),
        "a",
    );
    assert.equal(view.total.rate, 10);
    assert.equal(view.total.cost, 1);
    assert.equal(view.total.peak, 50);
    assert.equal(view.series[0].points[1], null);
    assert.equal(breakdown(view.series, 1).count, 0);
    assert.equal(view.partial, true);
});

test("Single-day gaps differ from zero-error samples", () => {
    const rows = [row("a", 0)];
    assert.equal(analyze(rows, [dates[1]], "a").total, null);
    const zero = analyze(rows, [dates[0]], "a");
    assert.equal(zero.total.rate, 0);
    assert.equal(breakdown(zero.series, 0).count, 1);
    assert.equal(zero.lead.delta, null);
});

test("A sustained increase gets a start marker, but an isolated spike does not", () => {
    const rows = dates.map((_, i) => row("a", i < 20 ? 1 : 9, i));
    assert.equal(analyze(rows, dates, "").lead.onset, 20);
    const spike = dates.map((_, i) => row("a", i === 29 ? 100 : 1, i));
    assert.equal(analyze(spike, dates, "").lead.onset, null);
    assert.equal(analyze(rows.slice(0, -1), dates, "").lead.delta, null);
});
