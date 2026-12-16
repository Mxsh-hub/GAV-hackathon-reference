import { resolveEndpointUrl } from './endpoints.ts';

export type ApiResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; status?: number; error: string };

const DEFAULT_TIMEOUT_MS = 8000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function requestJson<TResponse>(
  baseUrl: string,
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    timeoutMs?: number;
  } = {}
): Promise<ApiResult<TResponse>> {
  const url = resolveEndpointUrl(baseUrl, path);
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  let bodyStr: string | undefined;

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    bodyStr = JSON.stringify(options.body);
  }

  try {
    const res = await fetchWithTimeout(
      url,
      { method, headers, body: bodyStr },
      options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    );
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as { detail?: unknown; message?: unknown };
        if (typeof errJson.detail === 'string') detail = errJson.detail;
        else if (typeof errJson.message === 'string') detail = errJson.message;
      } catch {
        // ignore JSON parse failure on error body
      }
      return { ok: false, status: res.status, error: detail };
    }
    const data = (await res.json()) as TResponse;
    return { ok: true, data, status: res.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message };
  }
}

export async function requestFormData<TResponse>(
  baseUrl: string,
  path: string,
  formData: FormData,
  timeoutMs = 15000
): Promise<ApiResult<TResponse>> {
  const url = resolveEndpointUrl(baseUrl, path);
  try {
    const res = await fetchWithTimeout(
      url,
      { method: 'POST', body: formData },
      timeoutMs
    );
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as { detail?: unknown };
        if (typeof errJson.detail === 'string') detail = errJson.detail;
      } catch {
        // ignore
      }
      return { ok: false, status: res.status, error: detail };
    }
    const data = (await res.json()) as TResponse;
    return { ok: true, data, status: res.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message };
  }
}

export async function requestText(
  baseUrl: string,
  path: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<ApiResult<string>> {
  const url = resolveEndpointUrl(baseUrl, path);
  try {
    const res = await fetchWithTimeout(url, { method: 'GET' }, timeoutMs);
    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }
    const data = await res.text();
    return { ok: true, data, status: res.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message };
  }
}
