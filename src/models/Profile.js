import mongoose from 'mongoose'

const profileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },

    name: String,
    age: Number,
    gender: String,
    email: String,
    phone: String,

    bloodType: String,
    height: String,
    weight: String,

    country: String,
    countryCode: String,
    state: String,

    conditions: String,
    allergies: String,
    medications: String,

    emergencyContact: String
  },
  { timestamps: true }
)

export default mongoose.model('Profile', profileSchema)
