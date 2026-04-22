import express from 'express'
import {
  createContent,
  getContent,
} from '../controllers/contentController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, getContent)
  .post(protect, authorize('admin', 'instructor'), createContent)

export default router
