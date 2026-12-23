import type { ProblemDetailDto } from '~/types/api'

/**
 * Единый класс ошибки API, совместимый с Spring Boot RFC 7807 ProblemDetail.
 */
export class ApiError extends Error {
  readonly status: number
  readonly problem?: ProblemDetailDto

  constructor(message: string, status: number, problem?: ProblemDetailDto) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

export interface ApiClientOptions {
  baseUrl: string
  /**
   * Задел под будущую авторизацию (например, JWT из Spring Security):
   * верните токен, и клиент автоматически добавит Authorization: Bearer <token>.
   */
  getAccessToken?: () => string | null
}

function normalizeBaseUrl(baseUrl: string): string {
  const trimmed = (baseUrl || '/api/v1').trim()
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed
}

function extractErrorMessage(err: unknown): { message: string; status: number; problem?: ProblemDetailDto } {
  const fetchErr = err as {
    statusCode?: number
    status?: number
    data?: ProblemDetailDto | { message?: string } | string
    message?: string
  }
  const status = fetchErr?.statusCode ?? fetchErr?.status ?? 0
  const data = fetchErr?.data

  if (data && typeof data === 'object') {
    const problem = data as ProblemDetailDto
    if (problem.detail) {
      return { message: problem.detail, status, problem }
    }
    if (problem.title) {
      return { message: problem.title, status, problem }
    }
    if ('message' in data && typeof data.message === 'string') {
      return { message: data.message, status }
    }
  }

  if (typeof data === 'string' && data.trim().length > 0 && data.length < 240) {
    return { message: data, status }
  }

  if (status === 0) {
    return {
      message: 'Сервер недоступен. Проверьте, запущен ли Kotlin-бэкенд и корректен ли URL API.',
      status: 0,
    }
  }

  return {
    message: fetchErr?.message || `Ошибка запроса (HTTP ${status})`,
    status,
  }
}

export function createApiClient(options: ApiClientOptions) {
  const baseURL = normalizeBaseUrl(options.baseUrl)

  async function request<T>(
    path: string,
    init: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      query?: Record<string, string | number | boolean | undefined | null>
      body?: unknown
      timeoutMs?: number
    } = {},
  ): Promise<T> {
    const token = options.getAccessToken?.()
    const headers: Record<string, string> = {
      Accept: 'application/json',
    }
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const cleanQuery: Record<string, string | number | boolean> = {}
    if (init.query) {
      for (const [k, v] of Object.entries(init.query)) {
        if (v !== undefined && v !== null && v !== '') {
          cleanQuery[k] = v
        }
      }
    }

    try {
      return await $fetch<T>(`${baseURL}${path}`, {
        method: init.method ?? 'GET',
        query: Object.keys(cleanQuery).length > 0 ? cleanQuery : undefined,
        body: init.body as Record<string, unknown> | undefined,
        headers,
        timeout: init.timeoutMs ?? 12_000,
      })
    }
    catch (err) {
      const parsed = extractErrorMessage(err)
      throw new ApiError(parsed.message, parsed.status, parsed.problem)
    }
  }

  return {
    baseURL,
    get: <T>(path: string, query?: Record<string, string | number | boolean | undefined | null>) =>
      request<T>(path, { method: 'GET', query }),
    post: <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'POST', body }),
    put: <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'PUT', body }),
    patch: <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'PATCH', body }),
    delete: <T = void>(path: string) =>
      request<T>(path, { method: 'DELETE' }),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
