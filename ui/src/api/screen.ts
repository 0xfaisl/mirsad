import type { ScreenResponse } from '../types/screen';

export const API_BASE = 'http://127.0.0.1:8000';

export async function screenName(
  name: string,
  limit = 10
): Promise<ScreenResponse> {
  const res = await fetch(`${API_BASE}/screen`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, limit }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new Error(`Screening failed (${res.status}): ${text}`);
  }

  return res.json() as Promise<ScreenResponse>;
}
