import Chat from '../models/Chat.js'
import { geminiModel } from '../utils/gemini.js'

const SYSTEM_PROMPT = `
You are Mediro, a medical AI assistant.

Rules:
- Do NOT diagnose diseases
- Give general health guidance
- Suggest consulting a doctor when symptoms are serious
- Always include a medical disclaimer
`

export const chatWithBot = async (req, res) => {
  try {
    const userId = req.user.id
    const { message } = req.body

    if (!message) {
      return res.status(400).json({ message: 'Message is required' })
    }

    // Save user message
    await Chat.create({
      user: userId,
      role: 'user',
      message
    })

    // Get recent history
    const history = await Chat.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(6)
      .sort({ createdAt: 1 })

    const prompt = `
${SYSTEM_PROMPT}

Conversation:
${history.map(h => `${h.role}: ${h.message}`).join('\n')}

User: ${message}
Bot:
`

    const result = await geminiModel.generateContent(prompt)
    const reply = result.response.text()

    // Save bot reply
    await Chat.create({
      user: userId,
      role: 'bot',
      message: reply
    })

    res.json({ reply })
  } catch (err) {
    console.error('CHAT ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}
