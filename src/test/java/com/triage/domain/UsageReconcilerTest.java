package com.triage.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class UsageReconcilerTest {
    private static final LocalDate DAY = LocalDate.of(2026, 10, 19);
    private final UsageReconciler reconciler = new UsageReconciler();

    /** Builds a test observation for {@code service} and {@code region} with {@code requests} attempts and one error. */
    private UsageObservation usage(String service, String region, long requests) {
        return new UsageObservation(DAY, service, region, requests, 1, 40, BigDecimal.TEN);
    }

    /** Checks that canonical names win, exact duplicates disappear and separate regions survive. */
    @Test
    void prefersCanonicalSpellingAndPreservesDistinctRegions() {
        var canonical = usage("payments-api", "south", 50);
        var snapshot = reconciler.reconcile(List.of(
                usage("Payments-API", "south", 900), canonical, canonical,
                usage("payments-api", "east", 30)));
        assertThat(snapshot.rows()).extracting(DailyUsage::requests).containsExactly(50L, 30L);
        assertThat(snapshot.issues()).hasSize(2)
                .anyMatch(issue -> issue.contains("duplicate"))
                .anyMatch(issue -> issue.contains("conflicting"));
    }

    /** Checks that missing latency and negative cost leave valid traffic counts intact. */
    @Test
    void keepsTrafficWhenOptionalMetricsAreUnusable() {
        var raw = new UsageObservation(DAY, "Search", "south", 100, 3, null, BigDecimal.valueOf(-1));
        var snapshot = reconciler.reconcile(List.of(raw));
        assertThat(snapshot.rows()).containsExactly(new DailyUsage(DAY, "search", "south", 100, 3, null, null));
        assertThat(snapshot.issues()).hasSize(2);
    }

    /** Verifies that a missing service day produces a note without adding a synthetic row. */
    @Test
    void flagsMissingServiceDayWithoutCreatingTraffic() {
        var tomorrow = new UsageObservation(DAY.plusDays(1), "api", "west", 1, 0, 2, BigDecimal.ZERO);
        var snapshot = reconciler.reconcile(List.of(usage("api", "west", 5), usage("web", "west", 3), tomorrow));
        assertThat(snapshot.rows()).hasSize(3);
        assertThat(snapshot.issues()).singleElement().asString().contains("2026-10-20", "web", "Missing");
    }

    /** Verifies that the domain rejects an error count greater than the request count. */
    @Test
    void rejectsImpossibleCountsBeforePersistence() {
        assertThatThrownBy(() -> reconciler.reconcile(List.of(usage("api", "west", 0))))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
