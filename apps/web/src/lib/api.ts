const API_BASE = "/api/v1";

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details: unknown = null,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function rawFetch(path: string, init: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response = await rawFetch(path, init);

  if (response.status === 401 && !path.startsWith("/auth/")) {
    const refreshResp = await rawFetch("/auth/refresh", { method: "POST" });
    if (refreshResp.ok) {
      response = await rawFetch(path, init);
    }
  }

  if (!response.ok) {
    let code = "HTTP_ERROR";
    let message = response.statusText || "Request failed";
    let details: unknown = null;
    try {
      const body = await response.json();
      if (body?.error) {
        code = body.error.code ?? code;
        message = body.error.message ?? message;
        details = body.error.details ?? null;
      }
    } catch {
      // Non-JSON error body
    }
    throw new ApiClientError(code, message, response.status, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}
