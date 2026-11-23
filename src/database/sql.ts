/**
 * A timestamptz column as an ISO string in UTC with microseconds, e.g.
 * 2026-11-23T09:21:13.993516Z. A JS Date would drop the microseconds Postgres keeps.
 */
export function utcIso(column: string): string {
  return `to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
}
