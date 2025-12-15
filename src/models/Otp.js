import mongoose from 'mongoose'

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, default: null },
    phone: { type: String, default: null },
    otp: { type: String, required: true },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 300 // 5 minutes
    }
  },
  { timestamps: true }
)

export default mongoose.model('Otp', otpSchema)
