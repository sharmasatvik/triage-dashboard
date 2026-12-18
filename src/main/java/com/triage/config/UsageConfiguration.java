package com.triage.config;

import com.triage.domain.UsageReconciler;
import com.triage.service.UsageImportService;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class UsageConfiguration {
    /**
     * Provides the reconciliation rules shared by snapshot imports.
     */
    @Bean
    UsageReconciler usageReconciler() {
        return new UsageReconciler();
    }

    /**
     * Runs {@code imports} at startup to seed the database only when it has no usage rows.
     */
    @Bean
    ApplicationRunner initializeUsage(final UsageImportService imports) {
        return args -> imports.seedIfEmpty();
    }
}
