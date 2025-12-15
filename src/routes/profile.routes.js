import express from 'express'
import authMiddleware from '../middleware/auth.middleware.js'
import { saveProfile, getProfile } from '../controllers/profile.controller.js'

const router = express.Router()

router.get('/', authMiddleware, getProfile)
router.post('/', authMiddleware, saveProfile)

export default router
