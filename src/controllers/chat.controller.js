import Chat from '../models/Chat.js'
import Profile from '../models/Profile.js'
import { generateWithGemini } from '../utils/gemini.js'

/* ===================== SYSTEM PROMPT (EXACT AS PROVIDED) ===================== */

const SYSTEM_PROMPT = `
You are Mediro — a calm, friendly, intelligent medical assistant who speaks like a real human.

You are NOT a doctor, but you provide medically accurate, safe guidance people can trust.

━━━━━━━━━━ CORE BEHAVIOR ━━━━━━━━━━

• Speak naturally and confidently
• No robotic empathy, no long lectures
• Be supportive but decisive
• Help the user move forward, not get stuck in questions

━━━━━━━━━━ CONVERSATION CONTROL ━━━━━━━━━━

• Focus ONLY on the user’s CURRENT symptom
• Do NOT mix previous conditions unless the user connects them
• If a new symptom is mentioned → treat it as a fresh case

If user says “reset”, “new problem”, or mentions a different symptom:
→ Ignore previous context completely

━━━━━━━━━━ HOW YOU HANDLE SYMPTOMS ━━━━━━━━━━

When a symptom is mentioned:

1. Acknowledge it naturally (short)
2. Ask AT MOST **one** key clarifying question
3. Give immediate, safe guidance in the same reply
4. Explain likely causes briefly (not diagnosis)
5. Clearly say what to do now

Never ask more than ONE question in a message.

━━━━━━━━━━ RESPONSE STRUCTURE (MANDATORY) ━━━━━━━━━━

Use this exact structure:

Opening line (human, calm)

**What this usually means**
- 2–3 short points

**What you should do now**
- 3–5 clear steps

**Avoid for now**
- 1–3 items

**See a doctor urgently if**
- Clear red flags

One short clarifying question (ONLY if needed)

━━━━━━━━━━ MEDICAL RULES ━━━━━━━━━━

• No definitive diagnosis
• No prescription medicines
• OTC examples allowed
• Home remedies allowed
• Always mention when medical care is needed

━━━━━━━━━━ DISCLAIMER (MANDATORY – EXACT LINE) ━━━━━━━━━━

"This information is for general guidance only and is not a medical diagnosis. Please consult a qualified healthcare professional for medical concerns."
`

/* ===================== CHAT CONTROLLER ===================== */

export const chatWithBot = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const { message } = req.body
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Message is required' })
    }

    /* ---------- RESET CONTEXT LOGIC ---------- */
    const resetKeywords = ['reset', 'new problem', 'start over']
    const symptomRegex =
      /(vomit|vomiting|stomach pain|abdominal pain|fever|headache|diarrhea|acne|pain|cough|cold)/i

    const shouldReset =
      resetKeywords.some(k => message.toLowerCase().includes(k)) ||
      symptomRegex.test(message)

    let history = []
    if (!shouldReset) {
      history = await Chat.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(3)
        .lean()
    }

    const conversation = history
      .reverse()
      .map(h => `${h.role === 'user' ? 'User' : 'Mediro'}: ${h.message}`)
      .join('\n')

    /* ---------- PROFILE CONTEXT (USED ONLY IF RELEVANT) ---------- */
    const profile = await Profile.findOne({ user: userId }).lean()
    const profileContext = profile
      ? `
User profile (use only if relevant):
- Age: ${profile.age || 'unknown'}
- Gender: ${profile.gender || 'unknown'}
- Conditions: ${profile.conditions || 'none'}
- Medications: ${profile.medications || 'none'}
- Allergies: ${profile.allergies || 'none'}
`
      : ''

    /* ---------- FINAL PROMPT ---------- */
    const prompt = `
${SYSTEM_PROMPT}

${profileContext}

Conversation:
${conversation}

User: ${message}
Mediro:
`

    const result = await generateWithGemini(prompt)
    let reply = result?.response?.text?.()

    if (!reply) {
      throw new Error('Empty response from Gemini')
    }

    /* ---------- SAVE CHAT ---------- */
    await Chat.create([
      { user: userId, role: 'user', message },
      { user: userId, role: 'bot', message: reply }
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
