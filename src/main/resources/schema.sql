CREATE TABLE IF NOT EXISTS pulseboard_usage (
    usage_date DATE NOT NULL,
    service_name VARCHAR(100) NOT NULL,
    region VARCHAR(100) NOT NULL,
    requests BIGINT NOT NULL,
    errors BIGINT NOT NULL,
    p95_ms INTEGER,
    cost_usd DECIMAL(18, 2),
    PRIMARY KEY (usage_date, service_name, region)
);

CREATE TABLE IF NOT EXISTS pulseboard_issue (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    description VARCHAR(1024) NOT NULL
);
