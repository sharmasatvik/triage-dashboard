# Triage

Triage is a morning operations dashboard for finding services that need attention. It shows request volume, error rate and spend, then flags the service with the largest recent increase in error rate.

**Java 21 · Spring Boot 4.1.4 · Angular 22.3.4 · Spring JDBC · H2 / MySQL**

[Quick start](#quick-start) · [API reference](#api-reference) · [Project structure](#project-structure) · [Configuration](#configuration) · [Tests](#tests)

[![Triage dashboard showing the daily error breakdown, search service trend, service heatmap and replay timeline](docs/triage.png)](docs/triage.png)

## Quick start

For a fresh checkout, install JDK 21 and Node.js 24.15+ with npm. Make sure `java` and `node` are on your path or set `JAVA_HOME` for the JDK.

On Windows, run this command from the project root in PowerShell. It uses a portable Node 24 installation under `.tools/node-v24.*-win-x64` if present and otherwise checks your system path. The launcher changes the path only for its own process. Local runtimes are excluded from Git and the source ZIP.

```powershell
.\run.cmd
```

On any platform with Node on the path, run

```sh
node run.mjs
```

Open [Triage](http://127.0.0.1:8080) once Spring Boot starts. The first build needs network access for Maven and npm dependencies. The included Maven wrapper handles Maven installation. H2 runs in memory with the [bundled snapshot](src/main/resources/data/service-usage.json). Stop the server with Ctrl+C.

| Task | Command |
| --- | --- |
| Start the dashboard and API | `node run.mjs` |
| Compile the frontend and run the tests | `node run.mjs test` |
| Test and package the executable JAR | `node run.mjs build` |
| Run the packaged application with Java 21 alone | `java -jar target/triage.jar` |

For IDE development, import [pom.xml](pom.xml) as a Maven project with JDK 21. Run the `spring-boot:run` Maven goal to include the Angular build. The equivalent commands are `.\mvnw.cmd spring-boot:run` on Windows and `sh mvnw spring-boot:run` on macOS or Linux.

## Reading the dashboard

Start with **Error breakdown**. On October 30, search accounted for 9,911 of 12,884 failed requests (76.9%). The
adjacent chart shows how the service's error rate rose during the month. Use **Replay** to review the changes day by
day.

- **All services** and the date range apply to the entire dashboard. The footer always summarizes the full selection.
  The breakdown and the heatmap’s right column show the day selected on the timeline.
- Select a service in the breakdown or heatmap to change the chart. **Other services** expands the remainder of the
  daily ranking.
- Press `/` to search within the heatmap. Switch between error rate, peak p95 and cost to update both the map and chart.
  Stripes indicate missing values.
- Click a chart position or heatmap cell to select a day. Use the timeline slider to scrub or pause playback. On small
  screens, scroll the grid horizontally to explore more dates.
- **Data notes** lists issues across the complete snapshot.

| Metric         | Calculation                                                                                                          |
|----------------|----------------------------------------------------------------------------------------------------------------------|
| Total requests | Sum of recorded requests in the selection                                                                            |
| Error rate     | Total errors divided by total requests, expressed as a percentage. Zero requests gives an unknown rate.              |
| Total cost     | Sum of available USD values across the selection.                                                                    |
| Peak p95       | Highest available daily regional p95 in milliseconds. Daily percentiles cannot reconstruct a period-wide percentile. |

The chart initially selects the service with the largest error-rate increase of at least 0.25 percentage points over the
preceding period. The two periods each cover seven days, shortened equally for ranges below 14 days. Both require
complete dates and nonzero total traffic. If no service qualifies, the chart starts with the highest overall error rate.

For a qualifying service, **Rise begins** marks the first three-day run where each daily rate is at least 0.25
percentage points above the weighted rate of the preceding comparison window. The marker appears after the third day
during replay. See the [analysis module](src/main/webapp/app/features/dashboard/analysis/usage-analysis.ts) for the
rules.

## API reference

Spring Boot serves the Angular page at `GET /` and one read-only JSON endpoint. The default base URL is `http://127.0.0.1:8080`. The local application binds to loopback and has no authentication layer.

### GET /api/usage

Returns the complete, reconciled snapshot. The request takes no path or query parameters and no body. Filtering, sorting, search and comparisons run in Angular. There is no pagination or write endpoint.

```sh
curl -i -H "Accept: application/json" http://127.0.0.1:8080/api/usage
```

**200 OK** returns `application/json`. This excerpt shows one of the 239 rows and one of the six issues in the bundled snapshot.

```json
{
  "rows": [
    {
      "date": "2026-10-01",
      "service": "auth-api",
      "region": "ap-south-1",
      "requests": 179502,
      "errors": 263,
      "p95_ms": 89,
      "cost_usd": 39.13
    }
  ],
  "issues": [
    "2026-10-05 · media-resize — Missing p95. Omitted from latency calculations."
  ]
}
```

`rows` is an array ordered by date, service and region. Each combination appears at most once. `issues` is a sorted array of human-readable audit messages. A data-quality note can accompany a successful response.

| Row field | JSON type | Meaning |
| --- | --- | --- |
| `date` | string | Calendar date in `YYYY-MM-DD` format |
| `service` | string | Trimmed, lowercase service identifier |
| `region` | string | Source deployment region |
| `requests` | integer | Number of requests, including failed requests |
| `errors` | integer | Failed requests, from zero through `requests` |
| `p95_ms` | integer or null | Daily 95th-percentile latency in milliseconds |
| `cost_usd` | number or null | Recorded cost in US dollars |

A null metric is unknown. A missing service day has no row. Clients should preserve both distinctions when computing totals.

`HEAD /api/usage` returns response headers. `OPTIONS /api/usage` lists supported methods. Unknown routes return `404`, and unsupported methods on the usage endpoint return `405`. If a database read fails, the client may receive a `5xx` response. Check the server log for details. The application has no custom error schema.

See [UsageController](src/main/java/com/triage/controller/UsageController.java), [UsageResponse](src/main/java/com/triage/controller/UsageResponse.java) and the [Angular model](src/main/webapp/app/core/models/usage.model.ts) for the contract.

## Project structure

```text
triage-dashboard/
├── src/main/
│   ├── java/com/triage/
│   │   ├── TriageApplication.java       Spring Boot entry point
│   │   ├── config/                      Startup wiring
│   │   ├── controller/                  HTTP routes and response mapping
│   │   ├── service/                     Import and query transactions
│   │   ├── domain/                      Usage records, validation and reconciliation
│   │   └── repository/                  Storage interface, JDBC and JSON adapters
│   ├── resources/
│   │   ├── application.properties       Server, datasource and input settings
│   │   ├── schema.sql                   H2 and MySQL table definitions
│   │   └── data/service-usage.json      Original sample data
│   └── webapp/
│       ├── index.html                   Browser entry page
│       ├── main.ts                      Angular bootstrap
│       ├── styles/                      Global layout and typography
│       └── app/
│           ├── app.component.ts         Application root
│           ├── core/                    API service and response models
│           ├── features/dashboard/
│           │   ├── analysis/            Metrics, trends and alert rules
│           │   ├── components/          Error breakdown, trend chart and heatmap
│           │   └── dashboard.component.ts
│           └── shared/                  Icons, formatting and SVG helpers
├── src/test/webapp/                     Dashboard analysis tests
├── src/test/java/com/triage/            Domain and HTTP integration tests
├── pom.xml                              Java dependencies and build lifecycle
├── package.json                         Angular dependencies and npm scripts
├── build-web.mjs                        Angular compilation and asset bundling
└── run.mjs                              Cross-platform Maven wrapper launcher
```

### How data moves through Triage

1. **Startup.** Spring applies [schema.sql](src/main/resources/schema.sql). If the usage table is empty, `UsageImportService` reads the configured `UsageSource`. The JSON adapter expects an array of daily records with the same field names as the API rows.
2. **Reconciliation.** [UsageReconciler](src/main/java/com/triage/domain/UsageReconciler.java) resolves conflicts, checks optional metrics and reports gaps. `DailyUsage` rejects impossible counts. The domain code has no Spring or JDBC dependencies.
3. **Storage.** `JdbcUsageRepository` writes accepted rows and quality notes in one transaction. A failed import rolls back the writes.
4. **Read and display.** `UsageController` calls `UsageQueryService` and maps the snapshot to the HTTP response. Angular fetches it once on page load and recalculates the view locally.

To support another input format, implement `UsageSource` and configure Spring to inject that implementation. To change persistence, implement `UsageRepository`. When adding an API field, update the Java response, Angular model and integration assertions together.

## Configuration

The [application settings](src/main/resources/application.properties) read these environment variables at startup.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8080` | Local HTTP port |
| `USAGE_SOURCE` | `classpath:data/service-usage.json` | Spring resource URL for the initial import |
| `DB_URL` | `jdbc:h2:mem:triage;MODE=MySQL;DB_CLOSE_DELAY=-1` | JDBC connection URL |
| `DB_USER` | `sa` | Database username |
| `DB_PASSWORD` | Empty | Database password |

### Load a different snapshot

With H2, restart the process to create a fresh database. For example, in PowerShell run

```powershell
$env:USAGE_SOURCE = 'file:C:/data/service-usage.json'
node run.mjs
```

### Use MySQL

Create a dedicated schema and grant the application account `CREATE`, `SELECT` and `INSERT` privileges. Supply `DB_PASSWORD` through your environment or secret manager. Then set the connection details in the same shell.

```powershell
$env:DB_URL = 'jdbc:mysql://localhost:3306/triage'
$env:DB_USER = 'triage_app'
node run.mjs
```

The existing table names `pulseboard_usage` and `pulseboard_issue` preserve compatibility with earlier installations. **An existing usage table with rows skips the import.** Changing `USAGE_SOURCE` alone will leave those records untouched. Use a fresh schema to test a different dataset.

## Sample data and quality decisions

The input covers eight services from October 1–30, 2026. Of 241 source records, 239 are included. The dashboard reports **44,229,319 requests**, **167,518 errors** and **$16,713.25** in recorded cost. These totals reflect available data.

| Observation | Decision |
| --- | --- |
| Exact `payments-api` duplicate on October 12 | Counted once |
| Conflicting `Payments-API` record on October 19 | Kept the canonical lowercase record for that date and region |
| Missing `web-gateway` on October 19 | Flagged the gap without reassigning the conflicting record |
| Negative `search` cost on October 9 | Excluded the unverified amount and kept traffic and latency |
| Missing p95 for `media-resize` on October 5 and `auth-api` on October 15 | Kept both rows and omitted the missing values from latency calculations |

Import notes use the dates and services present in the file. The dashboard also fills in missing calendar dates between
the first and last observation with striped cells.

## Tests

Run `node run.mjs test`. On Windows you can also use `.\run.cmd test`. The launcher runs four frontend tests, compiles
Angular with strict template checks and runs six JUnit tests.

- [Dashboard analysis tests](src/test/webapp/usage-analysis.test.mjs) check error shares, day selection, regional
  aggregation, gaps and sustained increases.
- [UsageReconcilerTest](src/test/java/com/triage/domain/UsageReconcilerTest.java) covers duplicate resolution, region boundaries, invalid metrics, missing days and impossible counts.
- [DashboardIntegrationTest](src/test/java/com/triage/DashboardIntegrationTest.java) starts Spring Boot on a random port with isolated H2 data. It checks repeat imports, sample totals, the page, the JavaScript bundle and the JSON contract.

The automated suite uses H2. For a manual browser check, inspect `search`, select `web-gateway` for October 19 and confirm the missing day displays dashes. Switch to `search` for October 9 and confirm traffic is visible while cost remains unknown.
