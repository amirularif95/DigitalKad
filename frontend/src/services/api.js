const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.status = status
  }
}

export async function requestApi(path, { token, method = 'GET', body, signal, responseType } = {}) {
  if (!apiBase) throw new ApiError('Sambungan ke pelayan belum dikonfigurasi.')
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = 'Bearer ' + token
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timeout = setTimeout(abort, 25000)
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort, { once: true })
  try {
    const response = await fetch(apiBase + '/api' + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal,
    })
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new ApiError(data?.detail?.message || 'Permintaan tidak dapat diproses. Sila cuba lagi.', response.status)
    }
    if (response.status === 204) return null
    return await (responseType === 'blob' ? response.blob() : response.json())
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error
    throw new ApiError('Sambungan ke pelayan tidak dapat dicapai. Sila cuba lagi.')
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}

export function downloadFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
