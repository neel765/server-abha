import express from 'express'
import {
  addCredits,
  getCredits,
} from '../controllers/creditController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/add', protect, authorize('admin'), addCredits)
router.get('/:studentId', protect, getCredits)

export default router
