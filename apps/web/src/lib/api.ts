const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://finora-api-theta.vercel.app"
).replace(/\/+$/, "");

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("finora_token");
}

export function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("finora-auth-changed"));
  }
}

export function setToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("finora_token", token);
    notifyAuthChanged();
  }
}

export function clearToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("finora_token");
    notifyAuthChanged();
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (obj.error && typeof obj.error === "object") {
    const errObj = obj.error as {
      fieldErrors?: Record<string, string[]>;
      formErrors?: string[];
    };
    const parts: string[] = [];
    if (Array.isArray(errObj.formErrors)) {
      parts.push(...errObj.formErrors);
    }
    if (errObj.fieldErrors) {
      for (const [field, msgs] of Object.entries(errObj.fieldErrors)) {
        if (Array.isArray(msgs) && msgs.length > 0) {
          parts.push(`${field}: ${msgs.join(", ")}`);
        }
      }
    }
    if (parts.length > 0) return parts.join(" • ");
  }
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to reach Finora API. Please check your internet connection and try again."
    );
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => null);
    throw new Error(
      extractErrorMessage(errPayload, `Request failed (${res.status} ${res.statusText})`)
    );
  }
  return res.json() as Promise<T>;
}
