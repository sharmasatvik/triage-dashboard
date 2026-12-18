package com.triage.repository;

import com.triage.domain.UsageSnapshot;

public interface UsageRepository {
    /**
     * Returns whether any usage rows exist so startup can skip a previously
     * seeded database.
     */
    boolean hasData();

    /**
     * Stores the accepted rows and quality notes in {@code snapshot} without
     * replacing existing records.
     */
    void insert(UsageSnapshot snapshot);

    /**
     * Returns the full stored snapshot ordered by date, service and region,
     * including quality notes.
     */
    UsageSnapshot load();
}
