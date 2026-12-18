export interface Row {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  cost_usd: number | null;
  p95_ms: number | null;
}

export interface Snapshot {
  rows: Row[];
  issues: string[];
}
