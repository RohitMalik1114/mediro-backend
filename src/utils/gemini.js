import { GoogleGenerativeAI } from '@google/generative-ai'

let geminiModel = null

export const getGeminiModel = () => {
  // Return existing model if already created
  if (geminiModel) return geminiModel

  const apiKey = process.env.GEMINI_API_KEY

  // Hard fail if key missing (better than silent crash)
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY is missing from environment variables')
    throw new Error('GEMINI_API_KEY missing')
  }

  // Safe log (only first few chars)
  console.log('✅ GEMINI KEY PREFIX:', apiKey.slice(0, 6))

  // Initialize Gemini client
  const genAI = new GoogleGenerativeAI(apiKey)

  // IMPORTANT:
  // Use ONLY supported stable model for Node SDK
  geminiModel = genAI.getGenerativeModel({
    model: 'gemini-pro'
  })

  return geminiModel
}
