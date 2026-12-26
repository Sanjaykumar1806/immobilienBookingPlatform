/** Thin fetch wrapper for the FastAPI backend, usable from server and client components. */

export const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
// Server-side code may reach the API on a private network address (e.g. inside Docker).
const SERVER_API_URL = process.env.API_URL_INTERNAL ?? PUBLIC_API_URL;

const TOKEN_KEY = "vhs_token";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

function errorMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown })?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const d = detail[0] as { msg: string; loc?: (string | number)[] };
    const field = d.loc?.filter((l) => l !== "body").join(".");
    return field ? `${field}: ${d.msg}` : d.msg;
  }
  return fallback;
}

type Options = Omit<RequestInit, "body"> & { body?: unknown; auth?: boolean };

export async function api<T>(path: string, { body, auth = true, headers, ...init }: Options = {}): Promise<T> {
  const isServer = typeof window === "undefined";
  const h = new Headers(headers);
  const token = auth && !isServer ? tokenStore.get() : null;
  if (token) h.set("Authorization", `Bearer ${token}`);
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    h.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${isServer ? SERVER_API_URL : PUBLIC_API_URL}${path}`, { ...init, headers: h, body: payload });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(data, `Request failed (${res.status})`));
  return data as T;
}

/** Uploaded images are stored as API-relative paths; external URLs pass through. */
export function imageUrl(url: string | null | undefined): string {
  if (!url) return "/placeholder.svg";
  return url.startsWith("/uploads/") ? `${PUBLIC_API_URL}${url}` : url;
}

export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
