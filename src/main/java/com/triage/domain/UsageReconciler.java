package com.triage.domain;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class UsageReconciler {
    /**
     * Identifies service coverage on a date across all regions.
     */
    private record ServiceDay(LocalDate date, String service) {}

    /**
     * Combines a service day and region to identify one expected usage row.
     */
    private record RegionalDay(ServiceDay day, String region) {}

    /**
     * Resolves duplicates and conflicts in nonempty {@code observations},
     * preferring canonical names. Returns accepted rows and sorted quality
     * notes without changing the input.
     */
    public UsageSnapshot reconcile(final List<UsageObservation> observations) {
        if (observations.isEmpty()) {
            throw new IllegalArgumentException("Usage snapshot has no observations");
        }

        var accepted = new ArrayList<DailyUsage>();
        var issues = new ArrayList<String>();
        var seen = new HashSet<UsageObservation>();
        var keys = new HashSet<RegionalDay>();
        var days = new HashSet<ServiceDay>();

        // Stable ordering makes canonical spelling win even when the variant
        // arrives first.
        var ordered = observations.stream()
                                  .sorted(Comparator.comparing(UsageObservation::isCanonical)
                                                    .reversed())
                                  .toList();

        for (final var observation : ordered) {
            final var label = observation.date() + " · " + observation.service() + " — ";

            var day = new ServiceDay(observation.date(), observation.canonicalService());

            if (!seen.add(observation)) {
                issues.add(label + "Removed an exact duplicate.");
            } else if (!keys.add(new RegionalDay(day, observation.region()))) {
                issues.add(label + "Excluded conflicting totals. Kept the first canonical entry.");
            } else {
                accepted.add(verifyMetrics(observation, label, issues));
                days.add(day);
            }
        }

        reportGaps(days, issues);

        return new UsageSnapshot(accepted, issues.stream().sorted().toList());
    }

    /**
     * Keeps traffic from {@code row} and replaces invalid optional metrics with null.
     * Appends each warning to {@code issues} using {@code label} to identify the source record.
     */
    private DailyUsage verifyMetrics(final UsageObservation row
            , final String label
            , final List<String> issues) {
        Integer latency = row.p95Ms();

        if (latency == null || latency < 0) {
            issues.add(label + (latency == null ? "Missing" : "Negative") +
                    " p95. Omitted from latency calculations.");
            latency = null;
        }

        var cost = row.costUsd();

        if (cost == null || cost.signum() < 0) {
            issues.add(label + "Excluded unverified cost (" + cost + " USD). Kept usage.");
            cost = null;
        }

        return new DailyUsage(row.date()
                , row.canonicalService()
                , row.region()
                , row.requests()
                , row.errors()
                , latency, cost);
    }

    /**
     * Appends missing service and date combinations to {@code issues} using the
     * observed {@code days}. Dates absent from every service cannot be detected
     * here.
     */
    private void reportGaps(final Set<ServiceDay> days, final List<String> issues) {
        var services = days.stream().map(ServiceDay::service).distinct().toList();

        var dates = days.stream().map(ServiceDay::date).distinct().toList();

        for (final var date : dates) {
            for (final var service : services) {
                if (!days.contains(new ServiceDay(date, service))) {
                    issues.add(date + " · " + service + " — Missing service day." +
                            " No values inferred.");
                }
            }
        }
    }
}
