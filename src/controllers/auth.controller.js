import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import Otp from '../models/Otp.js'
import generateOtp from '../utils/generateOtp.js'
import sendEmailOtp from '../utils/sendEmailOtp.js'
import sendSmsOtp from '../utils/sendSmsOtp.js'

/**
 * =========================
 * LOGIN (after OTP verified)
 * =========================
 */
const login = async (req, res) => {
  try {
    const { email, phone } = req.body

    if (!email && !phone) {
      return res.status(400).json({ message: 'Email or phone required' })
    }

    let user = await User.findOne({
      ...(email ? { email } : { phone })
    })

    if (!user) {
      user = await User.create({
        email: email || null,
        phone: phone || null
      })
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({ token })
  } catch (err) {
    console.error('LOGIN ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

/**
 * =================
 * SEND OTP
 * =================
 */
const sendOtp = async (req, res) => {
  try {
    const { email, phone } = req.body

    if (!email && !phone) {
      return res.status(400).json({ message: 'Invalid request' })
    }

    const otp = generateOtp()

    await Otp.create({
      email: email || null,
      phone: phone || null,
      otp
    })

    if (email) {
      await sendEmailOtp(email, otp)
      console.log(`📧 EMAIL OTP to ${email}: ${otp}`)
    }

    if (phone) {
      await sendSmsOtp(phone, otp)
      console.log(`📱 SMS OTP to ${phone}: ${otp}`)
    }

    res.json({ message: 'OTP sent successfully' })
  } catch (err) {
    console.error('SEND OTP ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

/**
 * =================
 * VERIFY OTP
 * =================
 */
const verifyOtp = async (req, res) => {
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

    await record.deleteOne()

    res.json({ message: 'OTP verified' })
  } catch (err) {
    console.error('VERIFY OTP ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

/**
 * ✅ VERY IMPORTANT
 * EXPORT EVERYTHING
 */
export { login, sendOtp, verifyOtp }
