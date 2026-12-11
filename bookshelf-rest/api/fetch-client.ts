import type { ApiClient, RequestOptions } from '@mcp-rune/mcp-rune/core'

/**
 * Minimal `ApiClient` implementation backed by global `fetch`. Used by
 * `ModelService` (the framework's default DataLayer) to dispatch CRUD
 * against the local Express server in `api/`, presenting the token it is
 * built with as a bearer token.
 */
export class FetchApiClient implements ApiClient {
  constructor(
    public readonly baseUrl: string,
    private readonly token: string
  ) {}

  async get(
    url: string,
    params?: Record<string, unknown>,
    _options?: RequestOptions
  ): Promise<Record<string, unknown>> {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return this.#request('GET', `${url}${qs}`)
  }

  async post(
    url: string,
    data?: Record<string, unknown>,
    _options?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.#request('POST', url, data)
  }

  async put(
    url: string,
    data?: Record<string, unknown>,
    _options?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.#request('PUT', url, data)
  }

  async patch(
    url: string,
    data?: Record<string, unknown>,
    _options?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.#request('PATCH', url, data)
  }

  async delete(url: string, _options?: RequestOptions): Promise<Record<string, unknown>> {
    return this.#request('DELETE', url)
  }

  async #request(
    method: string,
    url: string,
    body?: unknown
  ): Promise<Record<string, unknown>> {
    const fullUrl = url.startsWith('http') ? url : `${this.baseUrl}/${url.replace(/^\//, '')}`
    const res = await fetch(fullUrl, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        ...(body !== undefined && { 'Content-Type': 'application/json' })
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`${method} ${fullUrl} → ${res.status}: ${text}`)
    }
    if (res.status === 204) return {}
    return (await res.json()) as Record<string, unknown>
  }
}
