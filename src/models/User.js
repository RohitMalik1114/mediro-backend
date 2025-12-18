import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String
    },
    phone: {
      type: String
    },
    provider: {
      type: String,
      enum: ['email', 'phone' , 'google'],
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

// Create partial unique indexes to avoid uniqueness conflicts on missing/null fields
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
)

userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } }
)

export default mongoose.model('User', userSchema)
