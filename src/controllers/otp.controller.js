import Otp from '../models/Otp.js'
import generateOtp from '../utils/generateOtp.js'
import sendEmailOtp from '../utils/sendEmailOtp.js'
import sendSmsOtp from '../utils/sendSmsOtp.js'

/**
 * SEND OTP
 * POST /auth/send-otp
 */
export const sendOtp = async (req, res) => {
  // 🔴 STEP 2 — DEBUG (DO NOT REMOVE UNTIL EVERYTHING WORKS)
  console.log('🔥 RAW BODY RECEIVED:', req.body)

  try {
    const { email, phone } = req.body

    // ❌ Invalid request
    if (!email && !phone) {
      console.log('❌ INVALID REQUEST — email & phone missing')
      return res.status(400).json({ message: 'Invalid request' })
    }

    // Generate OTP
    const otp = generateOtp()

    // Save OTP in DB
    await Otp.create({
      email: email || null,
      phone: phone || null,
      otp
    })

    // Send OTP
    if (email) {
      await sendEmailOtp(email, otp)
      console.log(`📧 EMAIL OTP SENT → ${email} : ${otp}`)
    }

    if (phone) {
      await sendSmsOtp(phone, otp)
      console.log(`📱 SMS OTP SENT → ${phone} : ${otp}`)
    }

    console.log('✅ OTP GENERATED SUCCESSFULLY:', otp)

    return res.json({ message: 'OTP sent' })
  } catch (err) {
    console.error('❌ SEND OTP ERROR:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

/**
 * VERIFY OTP
 * POST /auth/verify-otp
 */
export const verifyOtp = async (req, res) => {
  // 🔴 DEBUG
  console.log('🔥 VERIFY OTP BODY:', req.body)

  try {
    const { email, phone, otp } = req.body

    if (!otp || (!email && !phone)) {
      return res.status(400).json({ message: 'Invalid request' })
    }

    const record = await Otp.findOne({
      otp,
      ...(email ? { email } : { phone })
    })

    if (!record) {
      return res.status(400).json({ message: 'Invalid OTP' })
    }

    // OTP used → delete
    await record.deleteOne()

    console.log('✅ OTP VERIFIED & DELETED')

    return res.json({ message: 'OTP verified' })
  } catch (err) {
    console.error('❌ VERIFY OTP ERROR:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}
