export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function getApiBaseUrl(): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
  return `${base}api/v2`
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  const text = await res.text()
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : null

  if (!res.ok) {
    const code = typeof payload?.error === 'string' ? payload.error : 'request_failed'
    const message =
      typeof payload?.message === 'string'
        ? payload.message
        : `Request failed with status ${res.status}`
    throw new ApiError(res.status, code, message)
  }

  return payload as T
}
