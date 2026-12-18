package com.triage.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Locale;

/**
 * Source values before reconciliation. Retain original spelling for auditing.
 */
public record UsageObservation(LocalDate date
        , String service
        , String region
        , long requests
        , long errors
        , Integer p95Ms
        , BigDecimal costUsd) {

    /**
     * Returns the trimmed, lowercase service key used to match observations
     * across spelling variants.
     */
    public String canonicalService() {
        return service.strip().toLowerCase(Locale.ROOT);
    }

    /**
     * Indicates whether the original service name should take priority when
     * records conflict.
     */
    public boolean isCanonical() {
        return service.equals(canonicalService());
    }
}
