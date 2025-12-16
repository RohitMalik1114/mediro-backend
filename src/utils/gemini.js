import { GoogleGenerativeAI, GoogleGenerativeAIFetchError } from '@google/generative-ai'

let genAI = null

// Default models to try (order = preferred -> fallback)
const DEFAULT_MODELS = [
  process.env.GEMINI_MODEL, // allow override via env
  'models/gemini-1.5-flash',
  'models/gemini-1.5',
  'models/gemini-1.0'
].filter(Boolean)

const ensureClient = () => {
  if (genAI) return genAI

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY is missing from .env')
    throw new Error('GEMINI_API_KEY missing')
  }

  console.log('✅ GEMINI KEY PREFIX:', apiKey.slice(0, 6))
  genAI = new GoogleGenerativeAI(apiKey)
  return genAI
}

let cachedWorkingModel = null

const listAvailableModels = async () => {
  try {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return []

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    const res = await fetch(url, { method: 'GET' })
    if (!res.ok) {
      console.warn('ListModels failed', res.status, await res.text())
      return []
    }
    const data = await res.json()
    // data.models is expected
    return Array.isArray(data.models) ? data.models : []
  } catch (err) {
    console.warn('ListModels error', err)
    return []
  }
}

/**
 * Try generating content using a list of models until one succeeds.
 * This handles the case where certain models are not available for the
 * configured API version and falls back to alternatives.
 */
export const generateWithGemini = async (request, options = {}) => {
  const client = ensureClient()

  // If we have a cached working model, try it first
  const candidates = []
  if (cachedWorkingModel) candidates.push(cachedWorkingModel)

  const envModel = process.env.GEMINI_MODEL
  if (envModel && !candidates.includes(envModel)) candidates.push(envModel)

  // Add defaults
  for (const m of DEFAULT_MODELS) if (!candidates.includes(m)) candidates.push(m)

  // Query available models and add them (avoid duplicates)
  const available = await listAvailableModels()
  for (const m of available) {
    if (m.name && !candidates.includes(m.name)) candidates.push(m.name)
  }

  let lastErr
  for (const modelName of candidates) {
    try {
      console.log('Trying Gemini model:', modelName)
      const model = client.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(request)
      // cache successful model to avoid repeated list calls
      cachedWorkingModel = modelName
      return result
    } catch (err) {
      lastErr = err
      if (err instanceof GoogleGenerativeAIFetchError && err.status === 404) {
        console.warn(`Model ${modelName} not available (404) — trying next`)
        continue
      }
      // Other errors may be transient (quota/auth) — log and try next
      console.warn(`Error with model ${modelName}:`, err?.message || err)
      continue
    }
  }

  // If we exhausted list, try OpenAI fallback if available
  console.warn('All Gemini models returned 404. Attempting OpenAI fallback if configured.')

  if (process.env.OPENAI_API_KEY) {
    try {
      const { openai } = await import('../config/openai.js')

      // Convert request to a textual input for OpenAI
      let textInput = ''
      if (typeof request === 'string') textInput = request
      else if (Array.isArray(request)) {
        const parts = []
        for (const p of request) {
          if (typeof p === 'string') parts.push(p)
          else if (p && typeof p === 'object') {
            if (p.text) parts.push(p.text)
            else if (p.inlineData) parts.push('[IMAGE ATTACHED]')
          }
        }
        textInput = parts.join('\n')
      } else if (request && request.generateContentRequest && Array.isArray(request.generateContentRequest.contents)) {
        textInput = request.generateContentRequest.contents.map(c => c.parts?.map(p => p.text).join('\n') || '').join('\n')
      }

      const aiModel = process.env.OPENAI_MODEL || 'gpt-4o'
      console.log('Falling back to OpenAI model', aiModel)

      const resp = await openai.responses.create({
        model: aiModel,
        input: textInput || 'Hello'
      })

      // Normalize response to match Gemini SDK shape minimally
      const text = resp.output_text || (resp.output?.[0]?.content?.[0]?.text) || JSON.stringify(resp)
      return {
        response: {
          text: () => String(text)
        }
      }
    } catch (oerr) {
      console.warn('OpenAI fallback failed:', oerr)
      if (lastErr) throw lastErr
      throw oerr
    }
  }

  // If no OpenAI fallback, throw the last Gemini error
  if (lastErr) throw lastErr
  throw new Error('No Gemini models configured')
}

export const getGeminiClient = () => ensureClient()

