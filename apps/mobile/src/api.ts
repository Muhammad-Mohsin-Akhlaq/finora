declare const process: { env?: Record<string, string | undefined> } | undefined;

const API_BASE = (
  process?.env?.EXPO_PUBLIC_API_URL ?? "https://finora-api-theta.vercel.app"
).replace(/\/+$/, "");

export async function mobileFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(typeof err.error === "string" ? err.error : "Request failed");
  }
  return res.json() as Promise<T>;
}
