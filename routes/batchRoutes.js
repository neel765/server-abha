import express from 'express'
import {
  getBatches,
  updateBatch,
} from '../controllers/batchController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', protect, getBatches)
router.put('/:id', protect, authorize('admin'), updateBatch)

export default router
