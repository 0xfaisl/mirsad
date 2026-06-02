export const API_BASE = 'http://127.0.0.1:8000';

export interface BenchmarkData {
  recall_at_1pct_fp: { learned: number; baseline: number };
  ece: { before: number; after: number };
  auc: { learned: number; baseline: number };
  adversarial: Record<string, { learned: number; baseline: number }>;
  latency_ms: { median: number; p95: number };
  dataset: { entities: number; aliases: number; arabic_aliases: number };
}

export async function fetchBenchmark(): Promise<BenchmarkData> {
  const res = await fetch(`${API_BASE}/benchmark`);
  if (!res.ok) {
    throw new Error(`Benchmark fetch failed (${res.status})`);
  }
  return res.json() as Promise<BenchmarkData>;
}
