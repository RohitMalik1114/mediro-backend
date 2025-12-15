import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import connectDB from './src/config/db.js'
import authRoutes from './src/routes/auth.routes.js'
import chatRoutes from './src/routes/chat.routes.js'



dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Mediro backend running')
})

app.use('/auth', authRoutes)

connectDB()

app.listen(process.env.PORT, () => {
  console.log(`🚀 Mediro Backend running on port ${process.env.PORT}`)

app.use('/chat', chatRoutes)

})
