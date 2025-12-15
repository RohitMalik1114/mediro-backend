import Profile from '../models/Profile.js'

/**
 * CREATE or UPDATE profile
 */
export const saveProfile = async (req, res) => {
  try {
    const userId = req.userId

    const profile = await Profile.findOneAndUpdate(
      { user: userId },
      { ...req.body, user: userId },
      { new: true, upsert: true }
    )

    res.json(profile)
  } catch (err) {
    console.error('PROFILE SAVE ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

/**
 * GET profile
 */
export const getProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.userId })

    if (!profile) {
      return res.json(null)
    }

    res.json(profile)
  } catch (err) {
    console.error('PROFILE FETCH ERROR:', err)
    res.status(500).json({ message: 'Server error' })
  }
}
