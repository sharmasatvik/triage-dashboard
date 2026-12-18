package com.triage.service;

import com.triage.domain.UsageSnapshot;
import com.triage.repository.UsageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsageQueryService {
    private final UsageRepository repository;

    /**
     * Uses {@code repository} as the source of previously reconciled usage data.
     */
    public UsageQueryService(UsageRepository repository) {
        this.repository = repository;
    }

    /**
     * Reads rows and notes in a read-only transaction without reprocessing the
     * input file.
     */
    @Transactional(readOnly = true)
    public UsageSnapshot getSnapshot() {
        return repository.load();
    }
}
