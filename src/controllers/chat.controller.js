import Chat from '../models/Chat.js'
// Gemini helper will be imported dynamically where needed

const SYSTEM_PROMPT = `
You are Mediro, a medical AI assistant.

STRICT RULES:
- You must NOT diagnose diseases
- You must NOT prescribe medicines
- Give only general health guidance
- Suggest consulting a doctor for serious or persistent symptoms
- Always include a medical disclaimer at the end of every response
`

export const chatWithBot = async (req, res) => {
  try {
    // ✅ SAFE userId extraction (JWT compatible)
    const userId = req.user?.id || req.user?._id || req.userId

    if (!userId) {
      console.error('CHAT ERROR: Missing userId', req.user)
      return res.status(401).json({ message: 'Unauthorized' })
    }

    // Support JSON body or multipart/form-data with files
    const { message } = req.body || {}

    // If there's an uploaded audio but no transcript from client, prefer message field if provided
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Message is required' })
    }

    // 🔹 Fetch last messages BEFORE saving current one
    const history = await Chat.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()

    const conversation = history
      .reverse()
      .map(h => `${h.role === 'user' ? 'User' : 'Bot'}: ${h.message}`)
      .join('\n')

    // Build prompt and optional image part
    const basePrompt = `
${SYSTEM_PROMPT}

Conversation so far:
${conversation}

User: ${message}
Bot:
`

      // 🔹 Call Gemini safely (try multiple models if needed)
      const { generateWithGemini } = await import('../utils/gemini.js')

    // If image uploaded, construct parts with inlineData + text prompt
    const files = req.files || {}
    const imageFile = files.image?.[0]

    let result

    if (imageFile) {
      const mimeType = imageFile.mimetype || 'image/png'
      const b64 = imageFile.buffer.toString('base64')

      // Send an array of parts: image inline data + the textual prompt
      const parts = [
        { inlineData: { mimeType, data: b64 } },
        basePrompt
      ]

        result = await generateWithGemini(
          imageFile ? parts : basePrompt
        )
    } else {
        result = await generateWithGemini(basePrompt)
    }

    let reply = result?.response?.text?.()

    if (!reply) {
      throw new Error('Empty response from Gemini')
    }

    // 🔹 Force disclaimer (in case model forgets)
    if (!reply.toLowerCase().includes('not a medical professional')) {
      reply +=
        '\n\n⚠️ *Disclaimer: I am not a medical professional. This information is for educational purposes only. Please consult a qualified healthcare provider for medical advice.*'
    }

    // 🔹 Save both messages AFTER successful response
    await Chat.create([
      {
        user: userId,
        role: 'user',
        message
      },
      {
        user: userId,
        role: 'bot',
        message: reply
      }
    ])

    return res.json({ reply })
  } catch (err) {
    console.error('CHAT ERROR:', err)

    return res.status(500).json({
      message:
        'The medical assistant is temporarily unavailable. Please try again later.'
    })
  }
}
