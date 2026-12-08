import { ApiError } from "./apiError";

export { ApiError } from "./apiError";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

const DEFAULT_TIMEOUT_MS = 15_000;

/** `AbortSignal.any` with a fallback for browsers that predate it (Safari < 17.4, etc.). */
function combineSignals(caller: AbortSignal, timeout: AbortSignal): AbortSignal {
  if (typeof AbortSignal.any === "function") return AbortSignal.any([caller, timeout]);
  const combined = new AbortController();
  const forward = (source: AbortSignal) => () => combined.abort(source.reason);
  if (caller.aborted) combined.abort(caller.reason);
  else caller.addEventListener("abort", forward(caller), { once: true });
  if (timeout.aborted) combined.abort(timeout.reason);
  else timeout.addEventListener("abort", forward(timeout), { once: true });
  return combined.signal;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const timeoutController = new AbortController();
  const timeout = window.setTimeout(() => timeoutController.abort("timeout"), DEFAULT_TIMEOUT_MS);
  const signal = init?.signal
    ? combineSignals(init.signal, timeoutController.signal)
    : timeoutController.signal;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    if (timeoutController.signal.aborted && !init?.signal?.aborted) {
      throw new ApiError(408, "REQUEST_TIMEOUT", "The request took too long.", "");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    let body: { error?: { code: string; message: string; correlation_id: string } } | undefined;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    const error = body?.error;
    if (response.status === 401) {
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw new ApiError(
      response.status,
      error?.code ?? String(response.status),
      error?.message ?? response.statusText,
      error?.correlation_id ?? "",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, init?: Pick<RequestInit, "signal">) => request<T>(path, init),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined, headers }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
};
