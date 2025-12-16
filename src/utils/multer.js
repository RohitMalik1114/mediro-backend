import multer from 'multer'

// In-memory storage so we can forward buffers to Gemini or other services
const storage = multer.memoryStorage()

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10 MB max per file
  }
})

export default upload
