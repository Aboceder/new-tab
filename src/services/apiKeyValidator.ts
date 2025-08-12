export type Provider = 'openai' | 'claude' | 'gemini'

export interface CheckResult {
  key: string
  ok: boolean
  status: number | null
  message?: string
  latencyMs?: number
}

const withTimeout = async <T>(p: Promise<T>, ms = 8000): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms)
    p.then((v) => {
      clearTimeout(t)
      resolve(v)
    }).catch((e) => {
      clearTimeout(t)
      reject(e)
    })
  })
}

async function checkOpenAI(key: string, model?: string): Promise<Response> {
  // List models OR retrieve a specific model.
  const url = model
    ? `https://api.openai.com/v1/models/${encodeURIComponent(model)}`
    : 'https://api.openai.com/v1/models'
  return fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${key}`,
    },
  })
}

async function checkClaude(key: string /*, model?: string*/): Promise<Response> {
  // Anthropic currently exposes list models; specific retrieval not required for validity
  return fetch('https://api.anthropic.com/v1/models', {
    method: 'GET',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
  })
}

async function checkGemini(key: string, model?: string): Promise<Response> {
  // Google Generative Language supports specific model retrieval
  const base = 'https://generativelanguage.googleapis.com/v1'
  const url = model
    ? `${base}/models/${encodeURIComponent(model)}?key=${encodeURIComponent(key)}`
    : `${base}/models?key=${encodeURIComponent(key)}`
  return fetch(url, { method: 'GET' })
}

export async function checkKeys(
  provider: Provider,
  keys: string[],
  options?: { model?: string },
): Promise<CheckResult[]> {
  const { model } = options || {}
  const clean = Array.from(new Set(keys.map((k) => k.trim()).filter(Boolean)))
  const tasks = clean.map(async (key) => {
    const start = performance.now()
    try {
      const resp = await withTimeout(
        provider === 'openai'
          ? checkOpenAI(key, model)
          : provider === 'claude'
          ? checkClaude(key /*, model*/)
          : checkGemini(key, model),
      )
      const latencyMs = Math.round(performance.now() - start)
      const ok = resp.ok
      let message: string | undefined
      if (!ok) {
        try {
          const data = await resp.json()
          message = data?.error?.message || data?.message || JSON.stringify(data)
        } catch {
          message = resp.statusText
        }
      }
      return { key, ok, status: resp.status, message, latencyMs }
    } catch (e: any) {
      const latencyMs = Math.round(performance.now() - start)
      return { key, ok: false, status: null, message: e?.message || String(e), latencyMs }
    }
  })

  return Promise.all(tasks)
}
