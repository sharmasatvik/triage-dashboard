package com.triage.controller;

import com.triage.service.UsageQueryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usage")
public class UsageController {
    private final UsageQueryService queries;

    /**
     * Uses {@code queries} to retrieve snapshots without exposing persistence
     * details to the controller.
     */
    public UsageController(final UsageQueryService queries) {
        this.queries = queries;
    }

    /**
     * Returns the full snapshot and quality notes for GET /api/usage. Filtering
     * happens in the browser.
     */
    @GetMapping
    public UsageResponse usage() {
        return UsageResponse.from(queries.getSnapshot());
    }
}
