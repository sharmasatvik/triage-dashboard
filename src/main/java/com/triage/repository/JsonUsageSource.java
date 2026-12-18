package com.triage.repository;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.triage.domain.UsageObservation;
import com.triage.service.UsageSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class JsonUsageSource implements UsageSource {
    private final ObjectMapper mapper;
    private final Resource resource;

    /**
     * Uses {@code mapper} to decode the JSON array at the configured Spring
     * {@code resource}.
     */
    public JsonUsageSource(final ObjectMapper mapper
            , @Value("${triage.source}") final Resource resource) {
        this.mapper = mapper;
        this.resource = resource;
    }

    /**
     * Reads the source in file order, preserving duplicates and original
     * service names for reconciliation.
     */
    @Override
    public List<UsageObservation> read() {
        try (var input = resource.getInputStream()) {
            return Arrays.stream(mapper.readValue(input, SourceRow[].class))
                         .map(SourceRow::observation)
                         .toList();
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read " + resource.getDescription(), e);
        }
    }

    /**
     * Maps source fields p95_ms and cost_usd to nullable latency and cost values.
     */
    private record SourceRow(LocalDate date
            , String service
            , String region
            , long requests
            , long errors
            , @JsonProperty("p95_ms") Integer latency
            , @JsonProperty("cost_usd") BigDecimal cost) {
        /**
         * Converts this source row into an observation without applying domain rules.
         */
        UsageObservation observation() {
            return new UsageObservation(date, service, region, requests, errors, latency, cost);
        }
    }
}
