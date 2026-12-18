package com.triage.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;

/**
 * One accepted observation per service, region and date. Null metrics mean
 * unknown.
 */
public record DailyUsage(LocalDate date
        , String service
        , String region
        , long requests
        , long errors
        , Integer p95Ms
        , BigDecimal costUsd) {

    /**
     * Checks date, service and region, then enforces 0 ≤ errors ≤ requests.
     * Optional p95Ms and costUsd must be nonnegative when present.
     */
    public DailyUsage {
        Objects.requireNonNull(date);

        if (service.isBlank() || region.isBlank()) {
            throw new IllegalArgumentException("Service and region are required");
        }

        if (requests < 0 || errors < 0 || errors > requests) {
            throw new IllegalArgumentException("Invalid request or error count " +
                    "for " + service + " on " + date);
        }

        if ((p95Ms != null && p95Ms < 0) || (costUsd != null && costUsd.signum() < 0)) {
            throw new IllegalArgumentException("Accepted latency and cost must be nonnegative");
        }
    }
}
