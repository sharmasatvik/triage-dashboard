package com.triage.service;

import com.triage.domain.UsageObservation;

import java.util.List;

@FunctionalInterface
public interface UsageSource {
    /**
     * Returns raw observations in source order so reconciliation can resolve
     * ties consistently.
     */
    List<UsageObservation> read();
}
