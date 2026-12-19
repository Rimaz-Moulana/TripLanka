export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getBaseUrl() {
  if (typeof window !== 'undefined') return '';
  return process.env.API_INTERNAL_URL || 'http://localhost:4000';
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const url = `${getBaseUrl()}/api/v1${path.startsWith('/') ? path : `/${path}`}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    cache: options.cache ?? 'no-store',
  });

  if (res.status === 401 && !options.skipAuthRefresh && typeof window !== 'undefined' && !path.startsWith('/auth/')) {
    const refreshRes = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (refreshRes.ok) {
      return apiFetch<T>(path, { ...options, skipAuthRefresh: true });
    }
  }

  const text = await res.text();
  let json: { success?: boolean; data?: T; meta?: Record<string, unknown>; error?: ApiErrorPayload } = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiClientError(text || 'Invalid server response', res.status);
  }

  if (!res.ok || json.success === false) {
    throw new ApiClientError(
      json.error?.message || `Request failed with status ${res.status}`,
      res.status,
      json.error?.code || 'HTTP_ERROR',
      json.error?.details,
    );
  }

  return { data: json.data as T, meta: json.meta };
}

export async function uploadFile(file: File, entityType = 'general', entityId = 'general') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('entityType', entityType);
  formData.append('entityId', entityId);

  const res = await apiFetch<{ id: string; url: string; fileName: string }>('/uploads', {
    method: 'POST',
    body: formData,
  });
  return res.data;
}
