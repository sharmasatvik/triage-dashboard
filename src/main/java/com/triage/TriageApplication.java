package com.triage;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TriageApplication {
    /**
     * Starts the Triage web server and passes command-line {@code args} to Spring Boot.
     */
    public static void main(String[] args) {
        SpringApplication.run(TriageApplication.class, args);
    }
}
