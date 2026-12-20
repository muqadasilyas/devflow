import { auth } from "@/lib/firebase";

const API_URL = process.env.VITE_API_URL || "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    let detail = typeof body?.detail === "string" ? body.detail : body?.message;
    if (Array.isArray(body?.detail)) {
      // Validation errors (422): say which field is wrong.
      detail = body.detail.map((d: { loc: string[]; msg: string }) => `${d.loc[d.loc.length - 1]}: ${d.msg}`).join(", ");
    }
    throw new ApiError(detail ?? `Request failed (${response.status})`, response.status);
  }

  return body as T;
}
