import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      sparse: true,
      unique: true
    },
    phone: {
      type: String,
      sparse: true,
      unique: true
    },
    provider: {
      type: String,
      enum: ['email', 'phone'],
      required: true
    },
    otp: String,
    otpExpiresAt: Date,
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

export default mongoose.model('User', userSchema)
