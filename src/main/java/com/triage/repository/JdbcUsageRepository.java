package com.triage.repository;

import com.triage.domain.DailyUsage;
import com.triage.domain.UsageSnapshot;

import java.sql.Types;
import java.time.LocalDate;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcUsageRepository implements UsageRepository {
    private static final int BATCH_SIZE = 500;
    private final JdbcTemplate jdbc;

    /**
     * Uses the injected {@code jdbc} template for all snapshot queries and
     * batch writes.
     */
    public JdbcUsageRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Checks for at least one usage row, regardless of the number of quality
     * notes.
     */
    @Override
    public boolean hasData() {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM pulseboard_usage)", Boolean.class));
    }

    /**
     * Batch-inserts the rows and notes from {@code snapshot} within the caller’s
     * transaction.
     */
    @Override
    public void insert(UsageSnapshot snapshot) {
        jdbc.batchUpdate("""
                INSERT INTO pulseboard_usage
                    (usage_date, service_name, region, requests, errors, p95_ms, cost_usd)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, snapshot.rows(), BATCH_SIZE, (statement, row) -> {
            statement.setObject(1, row.date());
            statement.setString(2, row.service());
            statement.setString(3, row.region());
            statement.setLong(4, row.requests());
            statement.setLong(5, row.errors());
            statement.setObject(6, row.p95Ms(), Types.INTEGER);
            statement.setBigDecimal(7, row.costUsd());
        });

        jdbc.batchUpdate("INSERT INTO pulseboard_issue (description) VALUES (?)"
                , snapshot.issues()
                , BATCH_SIZE
                , (statement, issue) -> statement.setString(1, issue));
    }

    /**
     * Reads usage in date, service and region order and attaches the sorted quality notes.
     */
    @Override
    public UsageSnapshot load() {
        var rows = jdbc.query("""
                SELECT usage_date, service_name, region, requests, errors, p95_ms, cost_usd
                FROM pulseboard_usage ORDER BY usage_date, service_name, region
                """, (rs, index) -> new DailyUsage(rs.getObject("usage_date", LocalDate.class)
                , rs.getString("service_name")
                , rs.getString("region")
                , rs.getLong("requests")
                , rs.getLong("errors")
                , rs.getObject("p95_ms", Integer.class)
                , rs.getBigDecimal("cost_usd")));

        var issues = jdbc.queryForList(
                "SELECT description FROM pulseboard_issue ORDER BY description", String.class);

        return new UsageSnapshot(rows, issues);
    }
}
