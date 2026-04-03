const baseUrl = () =>
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export async function apiGet<T>(path: string): Promise<T> {
  const r = await fetch(`${baseUrl()}${path}`, { cache: "no-store" });
  if (!r.ok) {
    throw new Error((await r.text()) || r.statusText);
  }
  return r.json() as Promise<T>;
}

export async function apiPost<T, B = unknown>(
  path: string,
  body?: B
): Promise<T> {
  const r = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    throw new Error((await r.text()) || r.statusText);
  }
  return r.json() as Promise<T>;
}
