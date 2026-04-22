import express from 'express'
import {
  getAttendance,
  markAttendance,
  requestReschedule,
} from '../controllers/attendanceController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, getAttendance)
  .post(protect, authorize('admin', 'instructor'), markAttendance)

router.post('/:id/reschedule', protect, authorize('admin', 'student'), requestReschedule)

export default router
