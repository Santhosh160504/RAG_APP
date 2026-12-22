export interface Pdf {
  document_id: string
  filename: string
  total_pages: number
  total_chunks: number
  uploaded_at?: string
}

export interface Source {
  content: string
  metadata?: { page?: number; page_label?: string }
}

export interface Reply {
  answer: string
  source: Source[]
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api' + path, { cache: 'no-store', ...options })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload === null) {
    const detail = typeof payload?.detail === 'string' ? payload.detail : null
    throw new ApiError(detail || (response.status === 500 && path === '/chat/ask'
      ? 'Could not generate an answer. Check the server and Groq connection, then try again.'
      : 'Request failed. Check that the FastAPI server is running and try again.'), response.status)
  }
  return payload as T
}

export const api = {
  health: () => request<{ status: string }>('/health', { signal: AbortSignal.timeout(8000) }),
  list: () => request<Pdf[]>('/documents/', { signal: AbortSignal.timeout(15000) }),
  upload(file: File) {
    const body = new FormData()
    body.set('file', file)
    return request<Pdf>('/documents/upload', { method: 'POST', body })
  },
  remove: (id: string) => request('/documents/' + encodeURIComponent(id), { method: 'DELETE' }),
  ask: (id: string, question: string) => request<Reply>('/chat/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document_id: id, question }),
  }),
}
