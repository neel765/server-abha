import express from 'express'
import {
  convertTrialToStudent,
  createTrialBooking,
  getTrials,
  updateTrialStatus,
} from '../controllers/trialController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', createTrialBooking)
router.get('/', protect, authorize('admin'), getTrials)
router.put('/:id', protect, authorize('admin'), updateTrialStatus)
router.post('/:id/convert', protect, authorize('admin'), convertTrialToStudent)

export default router
