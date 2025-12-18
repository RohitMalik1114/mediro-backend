import jwt from 'jsonwebtoken'

const createToken = user =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  })

export const googleSuccess = async (req, res) => {
  try {
    const token = createToken(req.user)

    // Redirect back to frontend with token
    res.redirect(
      `http://localhost:5173/auth/success?token=${token}`
    )
  } catch (err) {
    res.redirect(
      `http://localhost:5173/auth/error`
    )
  }
}
