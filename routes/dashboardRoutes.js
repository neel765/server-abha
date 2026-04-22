import express from 'express'
import {
  getAdminDashboard,
  getInstructorDashboard,
  getStudentDashboard,
} from '../controllers/dashboardController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/student', protect, authorize('student'), getStudentDashboard)
router.get('/instructor', protect, authorize('instructor'), getInstructorDashboard)
router.get('/admin', protect, authorize('admin'), getAdminDashboard)

export default router
