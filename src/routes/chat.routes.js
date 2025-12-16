import express from 'express'
import { chatWithBot } from '../controllers/chat.controller.js'
import authMiddleware from '../middleware/auth.middleware.js'
import upload from '../utils/multer.js'

const router = express.Router()

// Accept JSON or multipart/form-data (image/audio). Use multer to parse files into memory.
router.post('/', authMiddleware, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), chatWithBot)

export default router
