package com.triage.service;

import com.triage.domain.UsageReconciler;
import com.triage.repository.UsageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsageImportService {
    private final UsageSource source;
    private final UsageReconciler reconciler;
    private final UsageRepository repository;

    /** Reads raw data from {@code source}, applies {@code reconciler} and stores the result in {@code repository}. */
    public UsageImportService(UsageSource source, UsageReconciler reconciler, UsageRepository repository) {
        this.source = source;
        this.reconciler = reconciler;
        this.repository = repository;
    }

    /** Imports rows and notes in one transaction when storage is empty. Existing data skips the source read. */
    @Transactional
    public void seedIfEmpty() {
        if (!repository.hasData()) {
            repository.insert(reconciler.reconcile(source.read()));
        }
    }
}
