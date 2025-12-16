import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import Otp from '../models/Otp.js'
import generateOtp from '../utils/generateOtp.js'
import sendEmailOtp from '../utils/sendEmailOtp.js'
import sendSmsOtp from '../utils/sendSmsOtp.js'

const createToken = user =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  })

/**
 * SEND OTP
 */
export const sendOtp = async (req, res) => {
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
      console.log(`📧 OTP sent to ${email}: ${otp}`)
    }

    if (phone) {
      await sendSmsOtp(phone, otp)
      console.log(`📱 OTP sent to ${phone}: ${otp}`)
    }

    res.json({ message: 'OTP sent successfully' })
  } catch (err) {
    console.error('SEND OTP ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

/**
 * VERIFY OTP + ISSUE JWT
 */
export const verifyOtp = async (req, res) => {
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

    let user = await User.findOne(
      email ? { email } : { phone }
    )

    if (!user) {
      const createPayload = { provider: email ? 'email' : 'phone' }
      if (email) createPayload.email = email
      if (phone) createPayload.phone = phone

      user = await User.create(createPayload)
    }

    await record.deleteOne()

    const token = createToken(user)

    res.json({
      message: 'OTP verified',
      token
    })
  } catch (err) {
    console.error('VERIFY OTP ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}
