import dotenv from 'dotenv'
dotenv.config() // ✅ MUST BE FIRST

import express from 'express'
import cors from 'cors'
import connectDB from './src/config/db.js'
import authRoutes from './src/routes/auth.routes.js'
import chatRoutes from './src/routes/chat.routes.js'
import passport from './src/config/passport.js'
import googleAuthRoutes from './src/routes/google.auth.routes.js'

// ✅ CREATE APP (THIS WAS MISSING)
const app = express()

// ================= MIDDLEWARE =================
app.use(cors())
app.use(express.json())

// ✅ PASSPORT INIT (AFTER app is defined)
app.use(passport.initialize())

// ================= ROUTES =================
app.use('/auth', googleAuthRoutes) // Google OAuth
app.use('/auth', authRoutes)       // OTP / Email auth
app.use('/chat', chatRoutes)

// ================= HEALTH CHECK =================
app.get('/', (req, res) => {
  res.send('Mediro backend running')
})

// ================= DB + SERVER =================
connectDB()

app.listen(process.env.PORT, () => {
  console.log(`🚀 Mediro Backend running on port ${process.env.PORT}`)
})
