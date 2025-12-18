import express from 'express'
import passport from 'passport'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const router = express.Router()

router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
)

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/' }),
  async (req, res) => {
    try {
      const email = req.user.emails[0].value
      const name = req.user.displayName

      // ✅ 1. FIND EXISTING USER
      let user = await User.findOne({ email })

      // ✅ 2. CREATE ONLY IF NOT EXISTS
      if (!user) {
        user = await User.create({
          email,
          name,
          provider: 'google'
        })
      }

      // ✅ 3. GENERATE JWT
      const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      )

      // ✅ 4. REDIRECT TO FRONTEND
      res.redirect(
        `http://localhost:5173/auth/success?token=${token}`
      )
    } catch (err) {
      console.error('Google auth error:', err)
      res.redirect('http://localhost:5173/login?error=google_auth_failed')
    }
  }
)

export default router
