import express from 'express'
import {
  createAnnouncement,
  getAnnouncements,
} from '../controllers/announcementController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, getAnnouncements)
  .post(protect, authorize('admin'), createAnnouncement)

export default router
