package com.triage;

import static org.assertj.core.api.Assertions.assertThat;

import com.triage.domain.DailyUsage;
import com.triage.repository.UsageRepository;
import com.triage.service.UsageImportService;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:integration;MODE=MySQL",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "triage.source=classpath:data/service-usage.json"
})
class DashboardIntegrationTest {
    @LocalServerPort int port;
    @Autowired UsageRepository repository;
    @Autowired UsageImportService imports;
    @Autowired ObjectMapper mapper;
    private final HttpClient client = HttpClient.newHttpClient();

    /** Verifies that a second import leaves the sample snapshot, totals and missing metrics unchanged. */
    @Test
    void reimportIsIdempotentAndPreservesVerifiedTotals() {
        var before = repository.load();
        imports.seedIfEmpty();
        assertThat(repository.load()).isEqualTo(before);
        var rows = before.rows();
        assertThat(rows).hasSize(239);
        assertThat(before.issues()).hasSize(6);
        assertThat(rows.stream().map(DailyUsage::service).distinct()).hasSize(8);
        assertThat(rows.stream().mapToLong(DailyUsage::requests).sum()).isEqualTo(44229319L);
        assertThat(rows.stream().mapToLong(DailyUsage::errors).sum()).isEqualTo(167518L);
        assertThat(rows.stream().map(DailyUsage::costUsd).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)).isEqualByComparingTo("16713.25");
        assertThat(rows).filteredOn(row -> row.p95Ms() == null).hasSize(2);
        assertThat(rows).filteredOn(row -> row.costUsd() == null)
                .extracting(DailyUsage::requests).containsExactly(273809L);
        assertThat(rows).filteredOn(row -> row.service().equals("payments-api")).hasSize(30)
                .anyMatch(row -> row.date().getDayOfMonth() == 19 && row.requests() == 95398);
    }

    /** Checks the dashboard assets and the JSON response against the Angular client contract. */
    @Test
    void servesAngularAndPreservesTheUsageContract() throws Exception {
        assertThat(get("/")).contains("<title>Triage · Service overview</title>", "<app-root>", "/app.js");
        assertThat(get("/app.js")).isNotBlank();
        var data = mapper.readTree(get("/api/usage"));
        assertThat(data.get("issues").size()).isEqualTo(6);
        assertThat(data.get("rows").size()).isEqualTo(239);
        var first = data.get("rows").get(0);
        assertThat(first.get("date").asString()).isEqualTo("2026-10-01");
        assertThat(first.get("service").asString()).isEqualTo("auth-api");
        assertThat(first.get("p95_ms").asInt()).isEqualTo(89);
        assertThat(first.get("cost_usd").asDouble()).isEqualTo(39.13);
    }

    /** Requests {@code path} from the test server and returns the body after checking for HTTP 200. */
    private String get(String path) throws Exception {
        var uri = URI.create("http://127.0.0.1:" + port + path);
        var response = client.send(HttpRequest.newBuilder(uri).GET().build(), HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        return response.body();
    }
}
