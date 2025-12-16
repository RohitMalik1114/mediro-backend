// src/middleware/auth.middleware.js
import jwt from 'jsonwebtoken'

export default function authMiddleware(req, res, next) {
  try {
    const header = req.headers['authorization'] || req.headers['Authorization'] || ''
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const token = header.split(' ')[1]
    if (!token) return res.status(401).json({ message: 'Unauthorized' })

    // Verify token and attach decoded payload to req.user
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // common shapes: { id: '...', iat:..., exp:... } or { _id: '...' }
    req.user = decoded
    // also provide a convenient userId field for compatibility
    req.userId = decoded.id || decoded._id || null

    // helpful debug log (remove in production)
    console.log('AUTH: token verified, userId =', req.userId)

    return next()
  } catch (err) {
    console.error('AUTH ERROR:', err && err.message ? err.message : err)
    return res.status(401).json({ message: 'Unauthorized' })
  }
}
