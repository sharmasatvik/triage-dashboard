package com.triage.domain;

import java.util.List;

public record UsageSnapshot(List<DailyUsage> rows, List<String> issues) {
    /**
     * Copies accepted {@code rows} and quality {@code issues} so callers cannot
     * mutate this snapshot.
     */
    public UsageSnapshot {
        rows = List.copyOf(rows);
        issues = List.copyOf(issues);
    }
}
