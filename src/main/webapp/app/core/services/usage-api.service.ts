import { Injectable } from "@angular/core";
import type { Snapshot } from "../models/usage.model";
@Injectable({ providedIn: "root" })
export class UsageApi {
  /** Fetches the complete usage snapshot. Rejects failed requests and snapshots with no rows. */
  async load(): Promise<Snapshot> {
    const response = await fetch("/api/usage");
    if (!response.ok)
      throw new Error("Usage request failed with HTTP " + response.status);
    const snapshot: Snapshot = await response.json();
    if (!snapshot.rows.length) throw new Error("Empty usage snapshot");
    return snapshot;
  }
}
