export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: object;
  signal?: AbortSignal;
}

export type ApiRequest = <T>(path: string, options?: ApiOptions) => Promise<T>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function responseError(status: number, data: unknown): ApiError {
  const fields: Record<string, string> = {};
  let detail: string | undefined;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, value] of Object.entries(data)) {
      if (key === 'detail' && typeof value === 'string') detail = value;
      else if (Array.isArray(value)) {
        const message = value.filter((item) => typeof item === 'string').join(' ');
        if (message) fields[key] = message;
      }
    }
  }
  const fallback = status >= 500
    ? 'The warehouse service is temporarily unavailable. Try again.'
    : 'The request could not be completed. Try again.';
  return new ApiError(detail || fields.non_field_errors || (Object.keys(fields).length
    ? 'Review the highlighted fields.'
    : fallback), status, fields);
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}, csrf?: string): Promise<T> {
  const { method = 'GET', body, signal } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (csrf) headers['X-CSRFToken'] = csrf;

  let response: Response;
  try {
    const timeout = AbortSignal.timeout(10_000);
    response = await fetch('/api' + path, {
      method, headers, signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin', cache: 'no-store',
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('Could not reach the warehouse service. Check your connection and try again.', 0);
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw responseError(response.status, data);
  if (data === null) throw new ApiError('The server returned an unexpected response.', response.status);
  return data as T;
}

export function isDenied(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Try again.';
}
