package com.triage.controller;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.triage.domain.DailyUsage;
import com.triage.domain.UsageSnapshot;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Pairs API-ready {@code rows} with human-readable {@code issues} for the
 * entire snapshot.
 */
public record UsageResponse(List<Row> rows, List<String> issues) {
    /**
     * Represents one date, service and region. Nullable p95Ms and costUsd map
     * to the snake_case JSON fields.
     */
    public record Row(LocalDate date
            , String service
            , String region
            , long requests
            , long errors
            , @JsonProperty("p95_ms") Integer p95Ms
            , @JsonProperty("cost_usd") BigDecimal costUsd) {
        /**
         * Maps a validated {@code usage} record to the API format, preserving
         * unknown metrics as null.
         */
        static Row from(final DailyUsage usage) {
            return new Row(usage.date()
                    , usage.service()
                    , usage.region()
                    , usage.requests()
                    , usage.errors()
                    , usage.p95Ms()
                    , usage.costUsd());
        }
    }

    /**
     * Converts {@code snapshot} to the response while preserving row order and
     * audit notes.
     */
    static UsageResponse from(final UsageSnapshot snapshot) {
        return new UsageResponse(snapshot.rows()
                                         .stream()
                                         .map(Row::from)
                                         .toList()
                , snapshot.issues());
    }
}
